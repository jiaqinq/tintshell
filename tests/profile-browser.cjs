// Optional integration test. Standalone build, offline, fresh temporary browser.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright-core',{paths:[path.resolve(__dirname,'../.qa'),__dirname]}));
async function run(browser){
  const p=await browser.newPage({offline:true,locale:'zh-CN',viewport:{width:1480,height:944},reducedMotion:'reduce'});
  p.setDefaultTimeout(4200);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  const g=s=>p.locator(s),click=s=>g(s).click(),esc=()=>p.keyboard.press('Escape');
  const file=pathToFileURL(path.resolve(__dirname,'../dist/TintShell.html')).href;
  await p.goto(file);
  const ids=await p.evaluate(()=>Object.keys(TintAudit));
  assert.equal(ids.length,40);
  const images=[];
  for(const id of ids){
    await click('#allAgents');
    await click('button[data-'+(['dsh','chatgpt'].includes(id)?'surface':'agent')+'="'+id+'"]');
    assert.equal(await g('#preview').getAttribute('data-surface-id'),id);
    await click('#evidence');
    const ref=await g('#auditNote a').first().getAttribute('href');
    assert.ok(ref.startsWith('https://'),id);
    assert.ok((await g('#auditNote p').first().innerText()).length>12,id);
    await esc();
    if(id==='codex'){
      assert.equal(await g('#effort').isVisible(),false);
      await click('#modelMenu');
    }
    const visible=await g('.cx-composer #effort').isVisible();
    assert.equal(visible,['codex','chatgpt'].includes(id),id);
    assert.equal(await g('#access').isVisible(),id==='codex',id);
    assert.equal(await g('.skinDock #skinSlider').isVisible(),id==='dsh',id);
    if(id==='dsh')assert.ok(await g('#skinSlider').evaluate(s=>s.getBoundingClientRect().bottom<=document.querySelector('.cx-composer').getBoundingClientRect().top));
    const overflow=await p.evaluate(()=>['.mock','#preview','.stageHead','.fitBar','.stageFoot'].filter(k=>{const e=document.querySelector(k);return e.scrollWidth>e.clientWidth+1;}));
    assert.deepEqual(overflow,[],id+' '+overflow);
    if(process.env.TINT_CONTACT_SHEET==='1'){
      const src=await g('.mock').screenshot({animations:'disabled'});
      images.push({id,src:'data:image/png;base64,'+src.toString('base64')});
    }
  }
  if(images.length){
    for(let start=0;start<images.length;start+=12){
      const group=images.slice(start,start+12);
      const s=await browser.newPage({offline:true,viewport:{width:1350,height:Math.ceil(group.length/3)*305}});
      await s.setContent('<body style="margin:0;background:#e5e7f0;display:grid;grid-template-columns:repeat(3,450px);grid-auto-rows:305px;font:600 16px system-ui">'+group.map(i=>'<div style="padding:7px 12px">'+i.id+'<img style="display:block;width:426px;height:264px;object-fit:contain;margin-top:5px" src="'+i.src+'"></div>').join(''));
      await s.screenshot({path:path.resolve(__dirname,'../.qa/profiles-'+start+'.png')});await s.close();
    }
  }
  await click('#reactionOpen');
  await g('#trackStyle').selectOption('prism');
  await g('#stepLabel').fill('My 星轨');
  await g('#stepColor').fill('#eecc44');
  await g('#stepWall').selectOption('city');
  const png=Buffer.from(require('../scenes/aurora-station.json').project.stickers[0].value.split(',')[1],'base64');
  await g('#upload-portrait').setInputFiles({name:'star.png',buffer:png,mimeType:'image/png'});
  await g('#sliderStudio .skinDock img').waitFor();
  await click('#applyReaction');
  assert.equal(await g('.cx-main .skinDock strong').innerText(),'My 星轨');
  const prior=await g('.wall').getAttribute('src');
  await g('#skinSlider').fill('3');
  assert.notEqual(prior,await g('.wall').getAttribute('src'));
  await g('#skinSlider').fill('1');
  assert.equal(await g('.cx-main .skinDock img').count(),1);
  await click('#projectOpen');
  const download=async selector=>{
    const [d]=await Promise.all([p.waitForEvent('download'),click(selector)]);
    return {name:d.suggestedFilename(),data:await fs.readFile(await d.path())};
  };
  const filedata=(await download('#projectSave')).data;
  const doc=JSON.parse(filedata);
  assert.equal(doc.reaction.style,'prism');assert.equal(doc.surface,'dsh');
  assert.equal(doc.reaction.steps[1].label,'My 星轨');
  const checked=require('../scene.cjs').prepareScene('my-skin',doc).project;
  assert.deepEqual(checked.reaction,doc.reaction);
  await esc();await click('[data-target=claude]');
  await click('#projectOpen');
  await g('#projectFile').setInputFiles({name:'sky.json',buffer:filedata,mimeType:'application/json'});
  await g('#skinSlider').waitFor();
  assert.equal(await g('.cx-main .skinDock strong').innerText(),'My 星轨');
  await click('#useTheme');
  for(const [key,expected] of [['dsh','tintshell-dsh.zip'],['web','TintShell-Web-Skin.zip'],['live','tintshell-live-chat.vsix']]){
    await g('#dynamicPacks select').selectOption(key);
    const pack=await download('#dynamicPacks .primary');
    assert.equal(pack.name,expected);assert.equal(pack.data.toString('ascii',0,2),'PK');
  }
  await esc();
  await click('#language');
  assert.ok((await g('#reactionOpen').innerText()).includes('Reactive slider'));
  for(const width of [320,375,545,768,1024,1280]){
    await p.setViewportSize({width,height:810});
    for(const id of ['chatgpt','dsh','codex']){
      await p.evaluate(id=>{location.hash='#agent/'+id;},id);
      await g('#preview[data-surface-id="'+id+'"]').waitFor();
      if(id==='codex')await click('#modelMenu');
      const errors=await p.evaluate(()=>['.cx-composer','.skinDock','.fitBar','#effortTray'].filter(s=>{
        const el=document.querySelector(s);
        return el&&el.offsetWidth>0&&el.scrollWidth>el.clientWidth+1;
      }));
      assert.deepEqual(errors,[],id+' '+width+' '+errors);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('OK: all 40 layout notes and control positions, custom portrait, slider, scene round trip and 3 opt-in downloads.');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome',headless:true,args:['--disable-extensions','--disable-sync','--disable-background-networking']});
  try{await run(b);}finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
