// Optional integration check. Only synthetic, silent media in a fresh offline profile.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {prepareScene} = require('../scene.cjs');
const {chromium} = require(require.resolve('playwright-core',{paths:[path.resolve(__dirname,'../.qa'),__dirname]}));

async function silentClip(page) {
  const bytes = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width=320; canvas.height=180;
    document.body.append(canvas);
    const ctx=canvas.getContext('2d'), stream=canvas.captureStream(6);
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});
    const parts=[];
    const recording=new Promise((resolve,reject)=>{
      recorder.ondataavailable=e=>parts.push(e.data);
      recorder.onstop=()=>resolve(new Blob(parts).arrayBuffer());
      recorder.onerror=e=>reject(e.error);
    });
    try {
      recorder.start();
      // Let Chrome mux a complete cluster before stopping the recorder.
      for(let i=0;i<16;i++){
        ctx.fillStyle='#16243d'; ctx.fillRect(0,0,320,180);
        ctx.fillStyle='#50dfbe'; ctx.fillRect(i*17,40,50,100);
        stream.getVideoTracks()[0].requestFrame();
        await new Promise(resolve=>setTimeout(resolve,180));
      }
      recorder.stop();
      return Array.from(new Uint8Array(await recording));
    } finally {
      for(const track of stream.getTracks())track.stop();
      canvas.remove();
    }
  });
  assert.ok(bytes.length>256,'Expected a recorded WebM with video frames');
  return {name:'silent-clip.webm',mimeType:'video/webm',buffer:Buffer.from(bytes)};
}

async function verify(browser) {
  const page=await browser.newPage({offline:true,locale:'zh-CN',viewport:{width:1440,height:900},
    acceptDownloads:true,reducedMotion:'no-preference'});
  const issues=[];
  page.on('pageerror',e=>issues.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url());});
  page.on('console',msg=>{if(msg.type()==='error')issues.push(msg.text().slice(0,240));});
  page.setDefaultTimeout(6000);
  const g=s=>page.locator(s),click=s=>g(s).click();
  async function download(selector){
    const [file]=await Promise.all([page.waitForEvent('download'),click(selector)]);
    return fs.readFile(await file.path());
  }
  async function drag(handle,dx,dy){
    const grip=g('.decal.active [data-handle='+handle+']');
    await grip.waitFor();
    const box=await grip.boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+dx,y+dy,{steps:6});
    await page.mouse.up();
  }
  async function playing(){
    try {
      await page.waitForFunction(()=>{
        const video=document.querySelector('#decals video');
        return video && video.readyState>=2 && !video.paused && video.currentTime>0.03;
      });
    } catch (error) {
      throw new Error(['Video playback unavailable',await g('#toast').textContent(),...issues].join(' - '),{cause:error});
    }
    assert.ok(await g('#decals video').evaluate(v=>v.autoplay && v.loop && v.muted && v.playsInline));
  }
  const wallpaper=require('../scenes/aurora-station.json').project.wall;
  const gif={name:'star-field.gif',mimeType:'image/gif',buffer:Buffer.from(wallpaper.split(',')[1],'base64')};
  const clip=await silentClip(page);
  await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/TintShell.html')).href);
  await click('[data-pane=stickers]');
  await g('#pics').setInputFiles([gif,clip]);
  await playing();
  assert.equal(await g('#decals .decal').count(),2);
  assert.ok(await g('#decals img').getAttribute('src')===wallpaper);
  const size=g('[data-sticker=size]'),angle=g('[data-sticker=angle]');
  // Drag handles preserve tenths, while the range control displays whole percentages.
  const layerSize=()=>g('.decal.active').evaluate(el=>parseFloat(el.style.getPropertyValue('--size')));
  const initialSize=await layerSize();
  await drag('se',38,25);
  const resized=await layerSize();
  assert.ok(resized>initialSize);
  await drag('turn',55,12);
  const rotated=Number(await angle.inputValue());
  assert.ok(rotated>0 && rotated<90);
  await click('#flipX');
  assert.ok(await g('#decals video').evaluate(v=>v.style.scale.startsWith('-1')));
  await click('#cover');
  assert.ok(await size.isDisabled());
  assert.equal(await g('.decal.cover video').evaluate(v=>getComputedStyle(v).objectFit),'cover');
  await click('#cover');
  assert.equal(await layerSize(),resized);
  assert.equal(Number(await angle.inputValue()),rotated);
  assert.equal(await g('.decal.cover').count(),0);
  await g('#replacement').setInputFiles(gif);
  await page.waitForFunction(()=>!!document.querySelector('.decal.active img'));
  assert.equal(await layerSize(),resized);
  assert.equal(Number(await angle.inputValue()),rotated);
  await g('#replacement').setInputFiles(clip);
  await playing();
  await click('#cover');
  await g('#wallFile').setInputFiles(gif);
  await page.waitForFunction(()=>document.querySelector('.wall').src.startsWith('data:image/gif;'));
  assert.ok(await g('.wall').getAttribute('src')===wallpaper);
  await click('#motion');
  assert.equal(await g('#decals video').count(),0);
  const stills=await g('#decals img').evaluateAll(nodes=>nodes.map(n=>n.src));
  assert.equal(stills.length,2);
  const wallPoster=await g('.wall').getAttribute('src');
  for(const poster of [...stills,wallPoster])assert.ok(/^data:image\/(png|webp|jpeg);base64,/.test(poster));
  await click('#motion');
  await playing();
  assert.ok(await g('.wall').getAttribute('src')===wallpaper);
  console.log('OK: animated GIF, silent WebM playback, static posters, corner scaling, rotation, flip and cover');

  await click('#projectOpen');
  const bytes=await download('#projectSave'), saved=JSON.parse(bytes);
  assert.ok(saved.wall===wallpaper && saved.wallPoster===wallPoster);
  assert.ok(saved.stickers[0].value===wallpaper && saved.stickers[0].poster===stills[0]);
  const video=saved.stickers[1];
  assert.equal(video.kind,'video');
  assert.equal(video.value,'data:video/webm;base64,'+clip.buffer.toString('base64'));
  assert.ok(video.poster===stills[1] && video.cover && video.behind && video.flipX);
  assert.equal(video.angle,rotated);
  assert.equal(video.size,resized);
  assert.doesNotMatch(bytes.toString(),/star-field\.gif|silent-clip\.webm|file:\/\//);
  await page.reload();
  assert.equal(await g('#decals .decal').count(),0);
  await click('#projectOpen');
  await g('#projectFile').setInputFiles({name:'sample.scene.json',mimeType:'application/json',buffer:bytes});
  await g('#projectDialog').waitFor({state:'hidden'});
  await playing();
  assert.equal(await g('.decal.cover video').count(),1);
  assert.ok(await g('#decals img').getAttribute('src')===wallpaper);
  await click('#community');
  await click('#share summary');
  await g('#author').fill('media-demo');
  const plain=JSON.parse(await download('#contribute'));
  assert.equal(plain.format,'tintshell-v1');
  assert.doesNotMatch(JSON.stringify(plain),/data:|stickers|wallPoster/);
  await g('#submissionKind').selectOption('full');
  assert.ok(await g('#contribute').isDisabled());
  await g('#rights').check();
  const doc=JSON.parse(await download('#contribute'));
  assert.equal(doc.format,'tintshell-community-scene-v1');
  assert.equal(doc.author,'media-demo');
  assert.equal(doc.remixOf,null);
  assert.deepEqual(doc.project,saved);
  const {summary,asset}=prepareScene('test-demo',doc.project);
  assert.equal(summary.stickers,2);
  assert.equal(summary.animatedWall,true);
  assert.ok(JSON.parse(asset.content).stickers[1].value===video.value);
  await page.keyboard.press('Escape');
  await click('#quickProject');
  await click('#projectShare');
  assert.equal(await g('#submissionKind').inputValue(),'full');
  assert.equal(await g('#rights').isChecked(),false);
  assert.ok(await g('#contribute').isDisabled());
  assert.deepEqual(issues,[]);
  console.log('OK: mixed-media project round trip, palette privacy and rights-confirmed full submission');
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome',headless:true,
    args:['--disable-extensions','--disable-sync','--disable-background-networking']});
  try{await verify(browser);}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
