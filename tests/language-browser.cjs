// Offline regression check for both languages. No installed clients are involved.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(require.resolve('playwright-core',{paths:[path.resolve(__dirname,'../.qa'),__dirname]}));

async function check(browser, demo) {
  const issues = [];
  async function open(locale) {
    const p = await browser.newPage({offline:true,locale,viewport:{width:1440,height:900}});
    p.setDefaultTimeout(5000);
    p.on('pageerror',err=>issues.push(err.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url());});
    return p;
  }
  const url=pathToFileURL(path.resolve(__dirname,'../dist/TintShell.html')).href;
  const page=await open('en-US');
  const g=s=>page.locator(s),click=s=>g(s).click(),close=()=>page.keyboard.press('Escape');
  const language=()=>g('html').getAttribute('lang');
  await page.goto(url);
  assert.equal(await language(),'en');
  assert.equal(await g('#name').innerText(),'Dusk');
  await click('#language');
  assert.equal(await g('#name').innerText(),'暮色山岚');
  await page.reload();
  assert.equal(await language(),'zh-CN');
  await page.goto(url+'?lang=en#agent/claude');
  assert.equal(await language(),'en');
  await click('#language');
  assert.match(page.url(),/\?lang=zh#agent\/claude$/);
  await click('#language');
  await page.goto(url);
  if(await g('#motion').getAttribute('aria-pressed')==='true')await click('#motion');
  // An explicitly entered name can match the Chinese source of the current English preset.
  await click('#rename');
  await g('#nameInput').fill('暮色山岚');
  await click('#confirmName');
  assert.equal(await g('#name').innerText(),'暮色山岚');
  await click('#undo');
  assert.equal(await g('#name').innerText(),'Dusk');
  await click('#rename');
  await g('#nameInput').fill('背景');
  await click('#confirmName');
  await click('#modelMenu');await g('#effort').fill('3');
  await click('#access');
  await click('[data-policy="1"]');
  await click('[data-pane=stickers]');
  await g('#noteText').fill('保存主题');
  await click('#addText');
  for(const en of [false,true]){
    await click('#language');
    assert.equal(await language(),en?'en':'zh-CN');
    assert.equal(await g('#name').innerText(),'背景');
    assert.equal(await g('#decals .decal span').textContent(),'保存主题');
    assert.equal(await g('#effortText').innerText(),en?'Max':'极高');
    assert.equal(await g('#access span').innerText(),en?'Workspace edits':'编辑工作区');
    assert.equal(await g('#motion').getAttribute('aria-pressed'),'false');
  }
  await click('#undo');
  assert.equal(await g('#decals .decal').count(),0);
  await click('#redo');
  assert.equal(await g('#decals .decal span').textContent(),'保存主题');
  await click('#export');
  const formats=await g('#formats option').evaluateAll(nodes=>nodes.map(n=>n.value));
  assert.equal(new Set(formats).size,23);
  for(const format of formats){
    await g('#formats').selectOption(format);
    const hint=await g('#how').textContent();
    assert.match(hint,/[A-Za-z]/,format);
    assert.doesNotMatch(hint,/\p{Script=Han}|undefined/u,format);
  }
  await close();
  await click('#community');
  await g('#search').fill('Tidal Night');
  assert.equal(await g('#collection .entry strong').innerText(),'Tidal Night');
  assert.match(await g('#hall p a').getAttribute('href'),/README\.en\.md#share-a-palette-with-the-community$/);
  await click('#hall .close');
  await click('#projectOpen');
  const [download]=await Promise.all([page.waitForEvent('download'),click('#projectShow')]);
  await download.saveAs(demo);
  const other=await open('zh-CN');
  await other.goto(url);
  assert.equal(await other.locator('html').getAttribute('lang'),'zh-CN');
  await other.goto(pathToFileURL(demo).href);
  assert.equal(await other.locator('html').getAttribute('lang'),'en');
  assert.equal(await other.locator('#name').innerText(),'背景');
  assert.equal(await other.locator('#decals .decal span').textContent(),'保存主题');
  await other.locator('#language').click();
  assert.equal(await other.locator('#effortText').innerText(),'极高');
  assert.deepEqual(issues,[]);
  console.log('OK: locale, storage, deep links, user content, history, 23 export hints, gallery and offline HTML');
}
(async()=>{
  const folder=await fs.mkdtemp(path.join(os.tmpdir(),'tintshell-language-'));
  const demo=path.join(folder,'demo.html');
  let browser;
  try{
    browser=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome',headless:true,
      args:['--disable-extensions','--disable-sync','--disable-background-networking']});
    await check(browser,demo);
  }finally{
    if(browser)await browser.close();
    await fs.rm(demo,{force:true});
    await fs.rmdir(folder);
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
