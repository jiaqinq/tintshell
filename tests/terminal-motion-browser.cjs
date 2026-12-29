// Offline integration test. Fake media is created in a fresh, silent Chrome
// page. Inspect the downloaded ZIP in memory, without starting any terminal.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright-core',{paths:[path.resolve(__dirname,'../.qa'),__dirname]}));

function unpack(data){
  const result={};
  for(let offset=0;data.readUInt32LE(offset)===0x04034b50;){
    const length=data.readUInt32LE(offset+18),n=data.readUInt16LE(offset+26);
    const name=data.toString('utf8',offset+30,offset+30+n);
    assert.equal(data.readUInt16LE(offset+8),0);
    offset+=30+n+data.readUInt16LE(offset+28);
    result[name]=data.subarray(offset,offset+length);
    offset+=length;
  }
  return result;
}

// Combine the two ordinary WebP canvas encodings into a timed, two-frame image.
function animatedWebP(frames){
  const size=n=>{const v=Buffer.alloc(4);v.writeUInt32LE(n);return v;};
  const chunk=(name,body)=>Buffer.concat([Buffer.from(name),size(body.length),body,Buffer.alloc(body.length%2)]);
  const dimensions=Buffer.from([0x7f,2,0,0x67,1,0]); // 640x360 minus one
  const parts=[Buffer.from('WEBP'),chunk('VP8X',Buffer.concat([Buffer.from([2,0,0,0]),dimensions])),
    chunk('ANIM',Buffer.alloc(6))];
  for(const [i,frame] of frames.entries()){
    const raw=Buffer.from(frame.split(',')[1],'base64');
    // Chrome may put VP8X and an ICC profile before the actual picture.
    let offset=12;
    while(offset<raw.length && !['VP8 ','VP8L'].includes(raw.toString('ascii',offset,offset+4))){
      const size=raw.readUInt32LE(offset+4);
      offset+=8+size+size%2;
    }
    assert.ok(offset<raw.length);
    const header=Buffer.concat([Buffer.alloc(6),dimensions,Buffer.from([i?220:120,0,0,2])]);
    parts.push(chunk('ANMF',Buffer.concat([header,raw.subarray(offset)])));
  }
  return 'data:image/webp;base64,'+chunk('RIFF',Buffer.concat(parts)).toString('base64');
}

async function media(page){
  return page.evaluate(async()=>{
    const c=document.createElement('canvas');c.width=640;c.height=360;
    document.body.append(c);
    const ctx=c.getContext('2d');
    function draw(n){
      ctx.fillStyle=n%2?'#f05840':'#004dbd';ctx.fillRect(0,0,640,360);
      ctx.fillStyle='#00ff70';ctx.fillRect(n*35,0,80,360);
    }
    draw(0);
    const poster=c.toDataURL('image/png'),frames=[c.toDataURL('image/webp')];
    draw(1);frames.push(c.toDataURL('image/webp'));
    const stream=c.captureStream(6),parts=[];
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});
    const done=new Promise((resolve,reject)=>{
      recorder.ondataavailable=e=>parts.push(e.data);
      recorder.onstop=()=>resolve(new Blob(parts,{type:'video/webm'}));
      recorder.onerror=e=>reject(e.error);
    });
    try{
      recorder.start();
      for(let i=0;i<16;i++){
        draw(i);stream.getVideoTracks()[0].requestFrame();
        await new Promise(resolve=>setTimeout(resolve,180));
      }
      recorder.stop();
      const clip=await done;
      if(clip.size<256)throw Error('No recorded video frames');
      const video=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=()=>reject(reader.error);
        reader.readAsDataURL(clip);
      });
      return {video,poster,frames};
    }finally{for(const track of stream.getTracks())track.stop();c.remove();}
  });
}

async function inspect(page,bytes){
  // Use Chrome's GIF decoder rather than trusting the GIF header/filename.
  return page.evaluate(async raw=>{
    const data=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));
    const decoder=new ImageDecoder({type:'image/gif',data});
    try{
      await decoder.tracks.ready;
      const track=decoder.tracks.selectedTrack;
      const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
      const delays=[],pictures=new Set();
      let flipped;
      for(let i=0;i<track.frameCount;i++){
        const {image}=await decoder.decode({frameIndex:i});
        try{
          c.width=image.displayWidth;c.height=image.displayHeight;
          delays.push(image.duration/1000);
          ctx.drawImage(image,0,0);pictures.add(c.toDataURL());
          if(i===0){
            const green=x=>ctx.getImageData(x,c.height/2,1,1).data[1];
            flipped=green(c.width-6)>green(6)+80;
          }
        }finally{image.close();}
      }
      return {frames:track.frameCount,width:c.width,height:c.height,delays,changes:pictures.size,flipped};
    }finally{decoder.close();}
  },bytes.toString('base64'));
}

async function run(browser){
  const page=await browser.newPage({offline:true,locale:'en-US',reducedMotion:'no-preference',viewport:{width:1440,height:900}});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  const g=s=>page.locator(s),click=s=>g(s).click(),escape=()=>page.keyboard.press('Escape');
  async function download(){
    const [f]=await Promise.all([page.waitForEvent('download'),click('#packageSave')]);
    assert.equal(f.suggestedFilename(),'TintShell-WezTerm.zip');
    return unpack(await fs.readFile(await f.path()));
  }
  const {video,poster,frames}=await media(page);
  const webp=animatedWebP(frames),sample=require('../scenes/aurora-station.json').project;
  const gif=Buffer.from(sample.wall.split(',')[1],'base64');
  const item={kind:'video',value:video,poster,x:25,y:36,size:20,angle:90,opacity:63,
    fx:'none',ink:'#ffffff',behind:false,flipX:true};
  const project={...sample,target:'pi',parts:{},stickers:[
    {...item,cover:true,behind:true,opacity:47},
    item,
    {...item,kind:'image',value:webp,angle:0},
    {...item,kind:'image',value:sample.wall,poster:sample.wallPoster,angle:0,flipX:false},
    {...item,kind:'image',value:sample.wall,poster:sample.wallPoster,angle:0}
  ]};
  await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/TintShell.html')).href);
  await page.evaluate(()=>{
    const encoder=TintGif;
    window.encodeCalls=0;
    window.TintGif={encode(...args){window.encodeCalls++;return encoder.encode(...args);}};
  });
  await click('#projectOpen');
  await g('#projectFile').setInputFiles({name:'demo.scene.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
  await g('#projectDialog').waitFor({state:'hidden'});
  await click('#useTheme');await click('[data-pack=wezterm]');await click('#checkView');
  assert.equal(await g('#encoded video').count(),2);
  assert.equal(await g('#encoded img').count(),3);
  assert.equal(await page.evaluate(()=>window.encodeCalls),0);
  await click('#designView');await click('#useTheme');await click('[data-pack=wezterm]');
  const pack=await download();
  assert.equal(await page.evaluate(()=>window.encodeCalls),4);
  assert.ok(gif.equals(pack['assets/wall.gif']));
  assert.ok(gif.equals(pack['assets/layer-4.gif']));
  const lua=pack['wezterm.lua'].toString();
  assert.equal(lua.match(/width = 'Cover'/g).length,2);
  assert.match(lua,/opacity = 0\.47/);
  assert.match(lua,/horizontal_offset = '-25%', vertical_offset = '-14%'/);
  assert.match(lua,/opacity = 0\.63/);
  assert.doesNotMatch(Object.keys(pack).join(' '),/webm|mp4|webp/);
  for(const i of [1,2,3,5]){
    const details=await inspect(page,pack['assets/layer-'+i+'.gif']);
    assert.ok(details.changes>1 && details.frames<=32,JSON.stringify(details));
    assert.ok(details.delays.reduce((a,b)=>a+b)<=4000);
    assert.ok(Math.max(details.width,details.height)<=(i===1?480:320));
    if(i===2)assert.ok(details.width<details.height,'rotation must change video bounds');
    if(i===3){
      assert.deepEqual(details.delays,[120,220]);
      assert.ok(details.flipped,'the first frame’s green stripe must move to the right');
    }
  }
  console.log('OK: unmodified GIFs, cover and positioned video, transformed GIF and timed WebP loops');
  await escape();await click('#motion');await click('#useTheme');await click('[data-pack=wezterm]');
  const still=await download();
  for(const base of ['wall','layer-1','layer-2','layer-3','layer-4','layer-5']){
    assert.equal(still['assets/'+base+'.png'].toString('ascii',1,4),'PNG');
  }
  assert.doesNotMatch(Object.keys(still).join(' '),/gif|webm|mp4/);
  assert.equal(await page.evaluate(()=>window.encodeCalls),4);
  const failure=await page.evaluate(async poster=>{
    try{
      await TintLayers.create({theme:TintPalette.presets[0],motion:true,
        stickers:[{kind:'video',value:'data:video/webm;base64,AAAA',poster}]});
      return '';
    }catch(e){return e.message;}
  },poster);
  assert.match(failure,/layer-1.*video/i);
  assert.deepEqual(errors,[]);
  console.log('OK: no preview transcoding, static-only export and corrupt video rejection');
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome',headless:true,
    args:['--disable-extensions','--disable-sync','--disable-background-networking']});
  try{await run(browser);}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
