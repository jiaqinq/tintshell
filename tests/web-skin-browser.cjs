// Standalone, offline integration check. The actual generated scripts and styles
// run in Chromium, with a simulated extension API and synthetic .invalid origins.
// No extension installation, site traffic or real browser profile is required.
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const path = require('node:path');

function members(bytes) {
  const zip = Buffer.from(bytes);
  const files = Object.create(null);
  let i = 0;
  while (zip.readUInt32LE(i) === 0x04034b50) {
    const n = zip.readUInt16LE(i+26), length = zip.readUInt32LE(i+18);
    const name = zip.toString('utf8', i+30, i+30+n);
    i += 30 + n + zip.readUInt16LE(i+28);
    assert.ok(!Object.hasOwn(files, name));
    files[name] = zip.subarray(i,i+length);
    i += length;
  }
  assert.equal(zip.readUInt32LE(i), 0x02014b50);
  return files;
}

function action(files, scripting) {
  let listener, badge;
  const chrome = {scripting, action:{
    onClicked:{addListener:fn=>{listener=fn;}},
    setBadgeText:async ({text})=>{badge=text;}
  }};
  vm.runInNewContext(files['worker.js'].toString(), {chrome, URL});
  assert.equal(typeof listener,'function');
  return async (url, id=12) => {badge=null; await listener({url,id}); return badge;};
}
module.exports = {members, action};

const site = 'https://test-page.invalid/';
const extension = 'https://test-package.invalid/';
const designer = 'https://test-designer.invalid/';
const pages = [
  ['chatgpt.com','<div data-message-author-role="user">Hello</div><div data-message-author-role="assistant">Reply</div><div id="prompt-textarea" contenteditable="true"></div>'],
  ['claude.ai','<div data-testid="user-message">Hello</div><div class="font-claude-response">Reply</div><div class="ProseMirror" contenteditable="true"></div>'],
  ['gemini.google.com','<user-query>Hello</user-query><model-response>Reply</model-response><rich-textarea><div contenteditable="true"></div></rich-textarea>'],
  ['copilot.microsoft.com','<div data-content="user-message">Hello</div><div data-content="ai-message">Reply</div><div id="userInput" contenteditable="true"></div>']
];

async function isolated(page) {
  const session = await page.context().newCDPSession(page);
  const {frameTree:{frame:{id:frameId}}} = await session.send('Page.getFrameTree');
  const {executionContextId:contextId} = await session.send('Page.createIsolatedWorld',{frameId,worldName:'Offline skin check'});
  const evaluate = async expression => {
    const output = await session.send('Runtime.evaluate',{contextId,expression,awaitPromise:true,returnByValue:true});
    assert.ok(!output.exceptionDetails, output.exceptionDetails?.exception?.description);
    return output.result.value;
  };
  return {session, frameId, evaluate};
}

// Chromium can emit the VP8 keyframes used by WebM via its canvas image encoder.
function frames() {
  const canvas = document.createElement('canvas');
  canvas.width=64;canvas.height=48;
  const ctx = canvas.getContext('2d');
  const images = ['#ffbb33','#5a4cef'].map(color=>{
    ctx.fillStyle=color;
    ctx.fillRect(0,0,64,48);
    return canvas.toDataURL('image/webp').split(',')[1];
  });
  return {images,poster:canvas.toDataURL('image/jpeg')};
}
function clip(images) {
  const element = (id,...children)=>{
    const payload = Buffer.concat(children);
    assert.ok(payload.length < 16383);
    return Buffer.concat([Buffer.from(id,'hex'),Buffer.from([64+(payload.length>>8),payload.length&255]),payload]);
  };
  const hex = bytes=>Buffer.from(bytes,'hex');
  const header = element('1a45dfa3',hex('4286810142f7810142f2810442f381084282847765626d4287810242858102'));
  const info = element('1549a966',hex('2ad7b1830f42404d808274735741827473'));
  const track = element('1654ae6b',element('ae',hex('d7810173c581018381018685565f565038'),element('e0',hex('b08140ba8130'))));
  const blocks = images.map((value,index)=>{
    const image=Buffer.from(value,'base64'), i=image.indexOf('VP8 ');
    assert.ok(i>=0);
    const data=image.subarray(i+8,i+8+image.readUInt32LE(i+4));
    return element('a3',Buffer.from([129,0,index*200,128]),data);
  });
  const cluster=element('1f43b675',hex('e78100'),...blocks);
  return 'data:video/webm;base64,'+Buffer.concat([header,element('18538067',info,track,cluster)]).toString('base64');
}

async function run(browser) {
  const html = require('../build.cjs').render();
  const context = await browser.newContext({offline:true,serviceWorkers:'block',reducedMotion:'no-preference'});
  const errors = [];
  let fixture = '', files, blockFrame = false, packageRequests = 0;
  await context.route('**/*', async route => {
    const url = route.request().url();
    if (url === designer) return route.fulfill({contentType:'text/html',body:html});
    if (url === site) return route.fulfill({contentType:'text/html',body:fixture,
      headers:{'Content-Security-Policy':"default-src 'none'; frame-src "+(blockFrame?"'none'":extension)}});
    const name = url.startsWith(extension) && url.slice(extension.length);
    if (name && files && Object.hasOwn(files,name)) {
      packageRequests++;
      const mime = {html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',
        gif:'image/gif',webm:'video/webm',jpeg:'image/jpeg'}[name.split('.').pop()];
      const csp = JSON.parse(files['manifest.json']).content_security_policy.extension_pages;
      const range = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range||'');
      if(range){
        const n=files[name].length, start=+range[1], end=range[2]?+range[2]:n-1;
        return route.fulfill({status:206,body:files[name].subarray(start,end+1),contentType:mime,
          headers:{'Content-Range':'bytes '+start+'-'+end+'/'+n,'Accept-Ranges':'bytes'}});
      }
      return route.fulfill({body:files[name],contentType:mime,headers:{'Content-Security-Policy':csp}});
    }
    errors.push('Unexpected URL '+url);
    await route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.message));
  let blockedNotice = false;
  page.on('console',m=>{
    if(m.type()!=='error')return;
    if(blockFrame && m.text().includes("frame-src 'none'"))blockedNotice=true;
    else errors.push(m.text());
  });
  page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText));
  fixture='<!doctype html><body></body>';
  await page.goto(site);
  const {images,poster} = await (await isolated(page)).evaluate('('+frames.toString()+')()');
  const video=clip(images);
  const doc = {
    format:'tintshell-scene-v1',theme:require('../palette.js').presets[0],motion:true,shown:true,
    wall:'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',wallPoster:poster,
    stickers:[
      {kind:'video',value:video,poster,size:20,x:80,y:20,angle:0,opacity:100,flipX:true},
      {kind:'text',value:'⭐ Star',size:6,x:10,y:80,angle:0,opacity:80,ink:'#ffffff',fx:'rotate'}
    ],
    parts:{ask:{color:'#fedcba'},answer:{color:'#cffeda'},input:{color:'#9cacfc'},code:{color:'#12abef'}}
  };
  // Package from the bundled designer after a real HTML parser has processed
  // the script and stylesheet boundaries. Opening tags must never leak out.
  await page.goto(designer);
  assert.equal(await page.locator('script[src],link[rel="stylesheet"]').count(),0);
  const packed = await page.evaluate(input=>Array.from(TintWebSkin.build(input).content),doc);
  files = members(packed);
  assert.match(files['layer.html'].toString(),/<script src="layer\.js" defer><\/script>/);
  console.log('OK: single-file designer exported the extension without leaking resource tags');
  for (const [host, chat, blocked=false] of [...pages,[...pages[0],true]]) {
    blockFrame = blocked;
    const origin = 'https://'+host;
    fixture = '<!doctype html><meta charset="utf-8"><main>'+chat+
      '<pre><code>hello()</code></pre><button data-testid="send-button">Send</button></main>';
    await page.goto(site);
    const {session,frameId,evaluate} = await isolated(page);
    await session.send('DOM.enable');
    await session.send('CSS.enable');
    const {styleSheetId} = await session.send('CSS.createStyleSheet',{frameId});
    const click = action(files,{
      async executeScript({target,world,func,args}) {
        assert.equal(world,'ISOLATED');
        assert.equal(target.tabId,12);
        assert.equal(target.frameIds?.[0],0);
        // Only the location object and chrome.runtime resource resolver are fixtures.
        const expression = '((location,chrome)=>('+func.toString()+')(...'+JSON.stringify(args)+'))('+
          JSON.stringify({origin,protocol:'https:'})+',{runtime:{getURL:path=>"'+extension+'"+path}})';
        return [{result:await evaluate(expression),documentId:frameId}];
      },
      async insertCSS(request) {
        assert.equal(request.target.documentIds[0],frameId);
        assert.equal(request.origin,'USER');
        await session.send('CSS.setStyleSheetText',{styleSheetId,text:files[request.files[0]].toString()});
      },
      async removeCSS(request) {
        assert.equal(request.target.documentIds[0],frameId);
        await session.send('CSS.setStyleSheetText',{styleSheetId,text:''});
      }
    });
    const colors = () => page.locator('main>*,main code').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).color));
    const before = await colors();
    const priorRequests = packageRequests;
    assert.equal(await click(origin+'/'), 'ON', host);
    assert.deepEqual((await colors()).slice(0,4),['rgb(254, 220, 186)','rgb(207, 254, 218)','rgb(156, 172, 252)','rgb(18, 171, 239)']);
    const layer = page.locator('.tintshell-decoration');
    assert.equal(await layer.evaluate(node=>getComputedStyle(node).pointerEvents),'none');
    assert.equal(await layer.evaluate(node=>node.inert && node.shadowRoot===null),true);
    if (blocked) {
      // The host disallows all frames. Keep the CSS usable, never retry or
      // bypass the denial and remove the CSS when the action is clicked again.
      await page.locator('[contenteditable]').fill('still usable');
      await page.locator('button').click();
      assert.ok(blockedNotice);
      assert.equal(packageRequests,priorRequests);
      assert.equal(await click(origin+'/'),'');
      assert.deepEqual(await colors(),before);
      assert.equal(await layer.count(),0);
      await session.detach();
      console.log('OK: strict frame-src policy blocked media. Styling and removal still work.');
      continue;
    }
    const frame = page.frame({url:extension+'layer.html'}) ||
      await page.waitForEvent('framenavigated', f=>f.url()===extension+'layer.html');
    await frame.waitForFunction(()=>document.querySelector('video')?.currentTime>0).catch(async err=>{
      console.error(errors,await frame.evaluate(()=>{
        const v = document.querySelector('video');
        return {video:v?.currentSrc,tag:v?.outerHTML,paused:v?.paused,error:v?.error?.message,ready:v?.readyState,
          width:innerWidth,height:innerHeight,images:document.images.length};
      }));
      throw err;
    });
    assert.ok(await frame.locator('video').evaluate(el=>el.muted && el.loop && el.playsInline));
    assert.equal(await frame.locator('.cover img').evaluate(el=>el.naturalWidth),1);
    assert.equal(await frame.locator('span').textContent(),'⭐ Star');
    assert.equal(await frame.locator('span').evaluate(el=>getComputedStyle(el).animationName),'spin');
    await page.locator('[contenteditable]').fill('local');
    await page.locator('button').click();
    await page.emulateMedia({reducedMotion:'reduce'});
    await frame.waitForFunction(()=>!document.querySelector('video') && document.querySelectorAll('img').length===2);
    assert.equal(await frame.locator('span').evaluate(el=>getComputedStyle(el).animationName),'none');
    assert.equal(await click(origin+'/'),'');
    assert.deepEqual(await colors(),before);
    assert.equal(await layer.count(),0);
    assert.equal(await page.locator('[contenteditable]').innerText(),'local');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await session.detach();
    console.log('OK: isolated fixture',host,'toggle, styles, WebM, GIF, text, reduced motion, removal');
  }
  assert.deepEqual(errors,[]);
  await context.close();
}
if(require.main===module)(async()=>{
  const {chromium} = require(require.resolve('playwright-core',{paths:[path.resolve(__dirname,'../.qa'),__dirname]}));
  const browser = await chromium.launch({channel:process.env.TEST_BROWSER||'chrome',headless:true,args:[
    '--disable-extensions','--disable-sync','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND'
  ]});
  try{await run(browser);} finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
