// Optional check of the actual generated HTML using an in-memory webview bridge.
// No editor, VS Code extension host, model, credentials or network access needed.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const vm=require('node:vm');
const {chromium}=require(require.resolve('playwright-core',{paths:[path.resolve(__dirname,'../.qa'),__dirname]}));
for(const name of ['palette','studio','stickers','zip','motion-gif','live-vsix'])require('../'+name+'.js');

async function media(page){
  return page.evaluate(async()=>{
    const canvas=document.createElement('canvas');
    canvas.width=128;canvas.height=72;
    document.body.append(canvas);
    const context=canvas.getContext('2d'),stream=canvas.captureStream(12);
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});
    const data=[];
    const file=new Promise((resolve,reject)=>{
      recorder.ondataavailable=e=>data.push(e.data);
      recorder.onstop=()=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);
        reader.readAsDataURL(new Blob(data,{type:'video/webm'}));
      };
      recorder.onerror=e=>reject(e.error);
    });
    recorder.start();
    for(let i=0;i<20;i++){
      context.fillStyle=i%2?'#5999AC':'#F88282';context.fillRect(0,0,128,72);
      stream.getVideoTracks()[0].requestFrame();
      await new Promise(resolve=>setTimeout(resolve,130));
    }
    recorder.stop();
    try{return {value:await file,poster:canvas.toDataURL('image/png')};}
    finally{stream.getTracks().forEach(t=>t.stop());}
  });
}

function unpack(doc){
  const bytes=Buffer.from(TintLiveVSIX.build(doc).content);
  const files={};
  for(let at=0;bytes.readUInt32LE(at)===0x04034b50;){
    const n=bytes.readUInt16LE(at+26),len=bytes.readUInt32LE(at+18),name=bytes.toString('utf8',at+30,at+30+n);
    at+=30+n+bytes.readUInt16LE(at+28);
    files[name]=bytes.toString('utf8',at,at+len);at+=len;
  }
  const sandbox={exports:{}};
  vm.runInNewContext(files['extension/extension.js'],sandbox,{timeout:1000});
  return {html:sandbox.markup('testNonce01'),appearance:JSON.parse(files['extension/appearance.json'])};
}

async function check(browser){
  const page=await browser.newPage({offline:true,viewport:{width:980,height:740},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('request',r=>{if(!/^(?:data:|about:|blob:)/.test(r.url()))errors.push(r.url());});
  page.setDefaultTimeout(5000);
  const clip=await media(page);
  const gif='data:image/gif;base64,'+Buffer.from(TintGif.encode(1,1,[
    new Uint8ClampedArray([42,24,56,255]),new Uint8ClampedArray([22,42,64,255])
  ],18)).toString('base64');
  const untrusted='<img src=x onerror="bad()">';
  const {html,appearance}=unpack({
    format:'tintshell-scene-v1',theme:{...TintPalette.presets[0],name:untrusted},motion:true,shown:true,wall:gif,
    wallPoster:clip.poster,parts:{input:{radius:23},send:{background:'#AA5599'},ask:{weight:700}},
    stickers:[{kind:'video',...clip,x:12,y:15,size:17,opacity:97,behind:true},
      {kind:'text',value:untrusted,size:3,x:85,y:20,fx:'float',opacity:90,ink:'#ffeedd'}]
  });
  const g=s=>page.locator(s),click=s=>g(s).click();
  const emit=msg=>page.evaluate(msg=>window.dispatchEvent(new MessageEvent('message',{data:msg,origin:location.origin,source:window})),msg);
  const sent=()=>page.evaluate(()=>window.sent);
  await page.evaluate(()=>{
    window.sent=[];
    window.acquireVsCodeApi=()=>({postMessage:m=>window.sent.push(m)});
  });
  await page.setContent(html);
  assert.deepEqual(await sent(),[{type:'ready'}]);
  await emit({type:'init',appearance,zh:false});
  assert.equal(await g('#title').innerText(),untrusted);
  assert.equal(await g('#front span').textContent(),untrusted);
  assert.equal(await g('#decor .wall img').getAttribute('src'),gif);
  assert.equal(await g('#composer').evaluate(e=>getComputedStyle(e).borderRadius),'23px');
  assert.equal(await g('#send').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(170, 85, 153)');
  await page.waitForFunction(()=>{const v=document.querySelector('video');return v?.muted&&v.loop&&v.currentTime>0;});
  await click('#motion');
  assert.equal(await g('video').count(),0);
  assert.equal(await g('#decor .wall img').getAttribute('src'),clip.poster);
  await click('#motion');
  await g('#input').fill('Test '+untrusted);
  await g('#send').evaluate(e=>e.click()); // Synthetic events must not send drafts.
  assert.deepEqual(await sent(),[{type:'ready'}]);
  await click('#send');
  assert.deepEqual((await sent()).at(-1),{type:'send',text:'Test '+untrusted,model:''});
  await emit({type:'models',items:[{id:'m1',name:'Offline fixture'}]});
  await emit({type:'sending',model:'m1',name:'Offline fixture'});
  await emit({type:'delta',text:untrusted});
  await emit({type:'delta',text:'\nsecond line'});
  await emit({type:'done',reason:''});
  assert.equal(await g('#feed .ask').textContent(),'Test '+untrusted);
  assert.equal(await g('#feed .answer').textContent(),untrusted+'\nsecond line');
  assert.equal(await g('#feed img').count(),0);
  assert.equal(await g('#model').inputValue(),'m1');
  await g('#input').fill('next');await click('#send');
  assert.deepEqual((await sent()).at(-1),{type:'send',text:'next',model:'m1'});
  await click('#send');assert.deepEqual((await sent()).at(-1),{type:'stop'});
  await emit({type:'done',reason:'cancelled'});
  assert.equal(await g('#input').inputValue(),'next');
  await click('#clear');assert.equal(await g('#feed .msg').count(),0);
  for(const width of [980,480,320]){
    await page.setViewportSize({width,height:640});
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth&&
      document.getElementById('send').getBoundingClientRect().right<=innerWidth));
  }
  await page.setContent(html);
  await emit({type:'init',appearance,zh:true});
  assert.equal(await g('#heading').textContent(),'与 Copilot 对话');
  await g('#input').fill('消息');await click('#send');await emit({type:'done',reason:'missing'});
  assert.match(await g('#status').textContent(),/没有可用模型/);
  assert.deepEqual(errors,[]);
  console.log('OK: generated webview in offline Chrome, data-only media, bilingual states, explicit send, cancellation and text-only replies.');
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome',headless:true,
    args:['--disable-extensions','--disable-sync','--disable-background-networking']});
  try{await check(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
