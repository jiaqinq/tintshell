// Optional development check. Uses a temporary, offline browser profile.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(require.resolve('playwright-core',{paths:[path.resolve(__dirname,'../.qa'),__dirname]}));

async function check(browser) {
  const page = await browser.newPage({offline:true, locale:'zh-CN',acceptDownloads:true,viewport:{width:1440,height:900}});
  page.setDefaultTimeout(4000);
  const problems = [];
  page.on('pageerror',e=>problems.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))problems.push('Network request '+r.url())});
  page.on('console',msg=>{if(msg.type()==='error')problems.push(msg.text())});
  const el=s=>page.locator(s);
  const click=s=>el(s).click();
  const value=s=>el(s).inputValue();
  const expectName=async name=>assert.equal(await el('#name').textContent(),name);
  const html=path.resolve(__dirname,'../dist/TintShell.html');
  await page.goto(pathToFileURL(html).href);
  await page.waitForFunction(()=>Array.from(document.images).every(i=>!i.src||(i.complete&&i.naturalWidth)));
  assert.equal(await el('.tile').count(),6);
  const image=await el('.tile img').first().screenshot();
  for(const i of [1,2,3,4,5,0]) {
    const tile=el('.tile').nth(i);
    await tile.click();
    await expectName(await tile.getAttribute('aria-label'));
    assert.equal(await el('#score').textContent(),'全部通过');
  }
  console.log('OK: all 6 themes render offline');
  for (const [width,height] of [[320,640],[375,812],[390,844],[430,860],[540,940],[768,1024],[950,750],[960,720],[1024,768],[1280,720],[1440,900],[1920,1080]]) {
    await page.setViewportSize({width,height});
    for(const type of ['codex','claude','terminal','pi','gemini']){
      const direct='[data-target='+type+']';
      if(await el(direct).isVisible()) await click(direct);
      else {await click('#allAgents');await click('[data-agent='+type+']');}
      for(const scene of ['chat','code','diff','log']){
        await click('[data-scene='+scene+']');
        const overflow=await page.evaluate(()=>['body','#canvas','#preview','.stage','.stageHead','.stageFoot','.editor'].filter(s=>{
          const e=document.querySelector(s);
          return e.scrollWidth>e.clientWidth+1;
        }));
        assert.deepEqual(overflow,[],width+'px '+type+' '+scene+' overflows '+overflow);
      }
    }
  }
  console.log('OK: 12 viewport sizes × 5 clients × 4 scenes');
  await click('#allAgents');
  const agents=await el('[data-agent]').evaluateAll(btns=>btns.map(b=>b.dataset.agent));
  assert.equal(agents.length,38);
  await page.keyboard.press('Escape');
  for(const id of agents) {
    await click('#allAgents');await click('[data-agent="'+id+'"]');
    await click('#export');assert.ok(await value('#content'));
    assert.ok(!(await el('#how').textContent()).includes('undefined'));
    await page.keyboard.press('Escape');
  }
  console.log('OK: every Agent and host profile selects a default export');
  await click('#wall');assert.equal(await el('.wall').isVisible(),false);await click('#wall');
  await click('#expand');assert.ok(await el('body.full').count());await page.keyboard.press('Escape');
  assert.equal(await el('body.full').count(),0);
  await el('#opacity').fill('50');assert.equal(await value('#opacity'),'50');
  await click('#undo');assert.equal(await value('#opacity'),'98');
  await click('#redo');assert.equal(await value('#opacity'),'50');
  await el('#hex-text').fill('#201E32');await el('#hex-text').press('Enter');
  assert.match(await el('#score').textContent(),/偏低/);
  await click('#check');await click('#repair');
  assert.equal(await el('#score').textContent(),'全部通过');
  await click('#undo');assert.equal(await value('#hex-text'),'#201E32');
  await click('#reset');assert.equal(await value('#hex-text'),'#F5F2FF');
  await el('#hex-accent').fill('abc');await el('#hex-accent').press('Enter');
  assert.equal(await value('#hex-accent'),'#AABBCC');
  console.log('OK: wallpaper, focus mode, opacity, contrast, repair, undo/redo, reset, short hex');
  await click('#store');await el('#nameInput').fill('测试 <主题>');await click('#confirmName');
  await page.reload();await click('[data-list=mine]');await click('.tile');await expectName('测试 <主题>');
  assert.equal(await value('#hex-accent'),'#AABBCC');
  const downloads={};
  await click('#export');
  const formats=await el('#formats option').evaluateAll(options=>options.map(o=>o.value));
  assert.equal(formats.length,23);
  for(const fmt of formats){
    await el('#formats').selectOption(fmt);
    const [download]=await Promise.all([page.waitForEvent('download'),click('#download')]);
    downloads[fmt]=await fs.readFile(await download.path(),'utf8');
    assert.equal(downloads[fmt],await value('#content'));
  }
  assert.equal(JSON.parse(downloads.claude).name,'测试 <主题>');
  assert.match(downloads.codex,/^codex-theme-v1:/);
  assert.match(downloads.terminal,/plist/);
  assert.equal(JSON.parse(downloads.palette).theme.accent,'#AABBCC');
  await page.keyboard.press('Escape');
  await click('#shuffle');
  const name=await el('#name').textContent();
  const file=buffer=>el('#jsonFile').setInputFiles({name:'example.tint.json',mimeType:'application/json',buffer:Buffer.from(buffer)});
  await file('{"theme":{}}');await page.getByText(/请选择有效的彩壳/).waitFor();await expectName(name);
  await file(downloads.palette);await page.getByText('已导入彩壳配色').waitFor();await expectName('测试 <主题>');
  console.log('OK: saved theme after reload, 23 downloads, malformed file and palette round trip');
  await el('#imageFile').setInputFiles({name:'my-local-picture.png',mimeType:'image/png',buffer:image});
  await page.getByText(/已在本地取色/).waitFor();
  await expectName('图片取色');
  assert.match(await el('.wall').getAttribute('src'),/^data:image\//);
  await click('#store');await click('#confirmName');
  await click('#export');await click('[data-out=palette]');
  assert.doesNotMatch(await value('#content'),/my-local-picture|data:image|blob:/);
  await page.reload();await click('[data-list=mine]');
  await el('.tile').first().click();
  await expectName('图片取色');
  assert.equal(await el('.wall').isVisible(),false);
  page.once('dialog',d=>d.accept());await el('.remove').first().click();
  assert.equal(await el('.tile').count(),1);
  await click('#community');
  await el('#search').fill('潮汐夜航');
  await click('.entry');
  await click('#store');await el('#nameInput').fill('海边');await click('#confirmName');
  await page.reload();await click('[data-list=mine]');await el('.tile').first().click();
  await click('#community');await click('#share summary');
  assert.equal(await value('#origin'),'tidal-night');
  await el('#author').fill('月光');
  const [submission]=await Promise.all([page.waitForEvent('download'),click('#contribute')]);
  const draft=JSON.parse(await fs.readFile(await submission.path(),'utf8'));
  assert.equal(draft.remixOf,'tidal-night');
  assert.equal(draft.author,'月光');
  assert.equal(draft.theme.name,'海边');
  assert.deepEqual(Object.keys(draft).sort(),['author','format','remixOf','theme']);
  console.log('OK: community search, save, reopen, remix attribution and submission');
  assert.deepEqual(problems,[]);
  console.log('OK: local picture processing, no photo data in saved palettes, delete, zero HTTP requests');
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome',headless:true,
    args:['--disable-extensions','--disable-sync','--disable-background-networking']});
  try{await check(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
