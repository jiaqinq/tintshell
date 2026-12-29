'use strict';
// Intercept every request. Never download a published asset in a test.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require(require.resolve('playwright-core',{paths:[path.resolve(__dirname,'../.qa'),__dirname]}));
const {readCommunity}=require('../community.cjs');
const {assetFor,renderGallery}=require('../gallery.cjs');
const {summary}=require('../gallery-counts.js');

async function check(browser){
  const works=readCommunity();
  const items=works.map(w=>({...w,filename:assetFor(w).filename}));
  const rows=items.map(w=>({name:w.filename,state:'uploaded',download_count:0}));
  const snapshot={releaseId:123,asOfUTC:'2026-01-01T06:00:00Z',counts:summary(rows,items)};
  const gallery=renderGallery(works,snapshot);
  const designer=await fs.readFile(path.join(__dirname,'../public/index.html'),'utf8');
  const page=await browser.newPage({locale:'zh-CN',viewport:{width:1440,height:960}});
  page.setDefaultTimeout(5000);
  const errors=[],api=[],origin='https://example.invalid/tintshell/';
  page.on('pageerror',e=>errors.push(e.message));
  let failed=false;
  await page.route('**/*',async route=>{
    const url=route.request().url();
    const scene=works.find(item=>item.sceneFile&&origin+item.sceneFile===url);
    if(scene)return route.fulfill({contentType:'application/json',body:assetFor(scene).content});
    if(url.startsWith(origin)){
      return route.fulfill({contentType:'text/html',body:url.includes('gallery.html')?gallery:designer});
    }
    if(url==='https://api.github.com/repos/jiaqinq/tintshell/releases/123/assets?per_page=100&page=1'){
      api.push(route.request().headers());
      return route.fulfill({status:failed?403:200,headers:{'access-control-allow-origin':'*'},json:failed?{}:rows});
    }
    errors.push(url);await route.abort();
  });
  const el=s=>page.locator(s),click=s=>el(s).click();
  const work=slug=>'#grid [data-slug="'+slug+'"]';
  const night=work('tidal-night');
  const target=rows.find(row=>row.name.startsWith('tidal-night--'));
  target.download_count=12;
  await page.clock.install();
  await page.goto(origin+'gallery.html?lang=zh');
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('已更新'));
  assert.equal(await el('.card').count(),items.length);
  assert.equal(await el(night+' strong').innerText(),'12');
  assert.equal(await el(night+' .dl').getAttribute('href'),'https://github.com/jiaqinq/tintshell/releases/download/gallery/'+target.name);
  assert.equal(await el(work('mosslight')+' strong').innerText(),'0');
  await click('[data-tone=light]');assert.equal(await el(night).count(),0);
  await click('[data-tone=all]');await el('#kind').selectOption('remix');
  await click(work('tidal-sunrise')+' .art');
  assert.equal(await el('#workTitle').innerText(),'晨光浅滩');
  await click('#feature .source a');
  await page.waitForFunction(()=>document.querySelector('#workTitle').innerText==='潮汐夜航');
  assert.equal(await el('.swatches button').count(),8);
  await page.keyboard.press('Escape');
  await el('#kind').selectOption('all');
  await el('#order').selectOption('popular');
  assert.equal(await el('.card').first().getAttribute('data-slug'),'tidal-night');
  await el('#search').fill('Private Search');assert.equal(await el('.card').count(),0);
  await click('#reset');await click('#language');await el('#search').fill('Tidal Night');
  assert.equal(await el('.card').count(),1);
  target.download_count=13;
  await page.clock.fastForward(121000);
  await page.waitForFunction(()=>document.querySelector('.dl strong')?.textContent==='13');
  failed=true;
  await page.clock.fastForward(121000);
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Saved counts'));
  assert.equal(await el(night+' strong').innerText(),'13');
  assert.equal(api.length,3);
  for(const headers of api){
    for(const key of ['authorization','cookie','referer'])assert.equal(headers[key],undefined);
  }
  await click(night+' .try');
  await page.waitForFunction(()=>document.querySelector('#name')?.textContent==='Tidal Night');
  assert.match(await el('nav .exhibit').getAttribute('href'),/gallery.html\?lang=en/);
  await click('#community');assert.equal(await el('#origin').inputValue(),'tidal-night');
  await page.goto(origin+'gallery.html?lang=en#theme/tidal-night');
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Saved counts'));
  assert.equal(await el('#feature strong').innerText(),'0');
  assert.equal(await el('#workTitle').innerText(),'Tidal Night');
  await click('#close');
  for(const width of [1366,1024,970,800,640,390,360,320]){
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth&&
      [...document.querySelectorAll('.card,.actions,.tools,nav')].every(el=>el.scrollWidth<=el.clientWidth+1)),width+'px');
  }
  await click('#submit');
  await page.waitForFunction(()=>document.querySelector('#hall')?.open&&document.querySelector('#share')?.open);
  const demo=works.find(w=>w.slug==='aurora-station');
  await page.goto(origin+'gallery.html?lang=en#theme/aurora-station');
  const frame=page.frameLocator('iframe.live');
  await frame.locator('#decals .decal').first().waitFor({state:'attached'});
  assert.equal(await frame.locator('#decals .decal').count(),demo.project.stickers.length);
  assert.match(await frame.locator('.wall').getAttribute('src'),/^data:image\/gif/);
  assert.equal(await frame.locator('#motion').getAttribute('aria-pressed'),'true');
  await frame.locator('#motion').click();
  assert.match(await frame.locator('.wall').getAttribute('src'),/^data:image\/png/);
  assert.ok((await el('#feature .dl').getAttribute('href')).endsWith(demo.sceneFile));
  await click('#feature .try');
  await el('#decals .decal').first().waitFor({state:'attached'});
  assert.equal(await el('#name').innerText(),'Aurora Station');
  await click('#projectOpen');
  const [download]=await Promise.all([page.waitForEvent('download'),click('#projectSave')]);
  const project=JSON.parse(await fs.readFile(await download.path(),'utf8'));
  for(const key of ['origin','scene','target','parts','wall','wallPoster','policy','effort','motion','stickers']){
    assert.ok(JSON.stringify(project[key])===JSON.stringify(demo.project[key]),key+' did not round-trip');
  }
  await page.keyboard.press('Escape');
  await click('#community');
  assert.equal(await el('#origin').inputValue(),demo.slug);
  await page.setViewportSize({width:1320,height:860});
  const orbit=works.find(w=>w.slug==='orbit-walk');
  await page.goto(origin+'gallery.html?lang=zh#theme/orbit-walk');
  const slider=page.frameLocator('iframe.live').locator('#skinSlider');
  await slider.waitFor();assert.equal(await slider.getAttribute('max'),'5');
  const initial=await frame.locator('.wall').getAttribute('src');
  await slider.fill('0');
  assert.notEqual(await frame.locator('.wall').getAttribute('src'),initial);
  assert.ok((await el('#feature .dl').getAttribute('href')).endsWith(orbit.sceneFile));
  await click('#feature .try');await el('#skinSlider').waitFor();
  assert.equal(await el('#skinSlider').inputValue(),'3');
  await click('#projectOpen');
  const [saved]=await Promise.all([page.waitForEvent('download'),click('#projectSave')]);
  const updated=JSON.parse(await fs.readFile(await saved.path(),'utf8'));
  assert.deepEqual(updated.reaction,orbit.project.reaction);
  assert.equal(updated.surface,'dsh');
  await page.keyboard.press('Escape');
  await click('[data-target=claude]');
  await click('#projectOpen');await click('#projectShare');
  assert.equal(await el('#includeReaction').isChecked(),false);
  await el('#author').fill('Test');await click('#rights');
  const [share]=await Promise.all([page.waitForEvent('download'),click('#contribute')]);
  assert.equal(JSON.parse(await fs.readFile(await share.path(),'utf8')).project.reaction,undefined);
  assert.ok(api.every(h=>!h.authorization&&!h.cookie&&!h.referer));
  assert.deepEqual(errors,[]);
  console.log('OK: gallery, timer, private search, filters, snapshot, failed API, remix, submission and 8 viewport sizes');
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome',headless:true,
    args:['--disable-extensions','--disable-background-networking','--disable-sync']});
  try{await check(browser)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
