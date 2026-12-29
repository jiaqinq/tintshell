// Local HTML only. Verify what a browser downloads; never open a native client.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright-core',{paths:[path.resolve(__dirname,'../.qa'),__dirname]}));
function members(bytes){
  const files={};let off=0;
  while(bytes.readUInt32LE(off)===0x04034b50){
    const size=bytes.readUInt32LE(off+18),n=bytes.readUInt16LE(off+26),name=bytes.toString('utf8',off+30,off+30+n);
    off+=30+n+bytes.readUInt16LE(off+28);files[name]=bytes.subarray(off,off+size);off+=size;
  }
  return files;
}
async function run(b){
  const p=await b.newPage({offline:true,locale:'zh-CN',viewport:{width:1440,height:900}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  p.setDefaultTimeout(10000);
  const g=s=>p.locator(s),click=s=>g(s).click(),esc=()=>p.keyboard.press('Escape');
  const download=async selector=>{
    const [file]=await Promise.all([p.waitForEvent('download'),click(selector)]);
    return fs.readFile(await file.path());
  };
  await p.goto(pathToFileURL(path.resolve(__dirname,'../dist/TintShell.html')).href);

  const shot=async name=>{if(process.env.SHOTS09)await p.screenshot({path:path.join(__dirname,'../.qa','09-'+name+'.png')});};
  await click('#original');
  await g('#rawView img').evaluate(i=>i.decode());
  await shot('actual');
  await click('#proofOpen');
  const keys=await g('#proofPick option').evaluateAll(list=>list.map(o=>o.value));
  assert.equal(keys.length,40);
  for(const id of keys){
    await g('#proofPick').selectOption(id);
    assert.ok(await g('#proofImage').evaluate(async i=>{await i.decode();return i.naturalWidth>=320;}),id);
    assert.match(await g('#proofRun').getAttribute('href'),/^https:\/\/github.com\/jiaqinq\/tintshell\/actions\/runs\/\d+$/);
  }
  await esc();await click('[data-target=terminal]');
  assert.match(await g('#rawView strong').innerText(),/Codex CLI/);
  await click('#proofBack');
  const switchTo=async (id,view='agent')=>{
    await p.evaluate(hash=>location.hash=hash,'#'+view+'/'+id);
    await g('#preview[data-surface-id="'+id+'"]').waitFor({state:'attached'});
  };
  for(const id of keys){
    await switchTo(id,'actual');
    await g('#rawView').waitFor();
    const verified=await p.evaluate(async key=>{
      const img=document.querySelector('#rawView img'),row=TintVerified[key];
      await img.decode();
      return img.alt===TintEvidence.title(key,row)&&img.naturalWidth>200&&document.querySelector('.mock').inert;
    },id);
    assert.equal(verified,true,id);
    if(['zed','cursor','antigravity','dsh'].includes(id)){
      const a=await g('#rawView img').getAttribute('src');await click('#proofCompare');
      await g('#rawView img').evaluate(i=>i.decode());assert.ok(await g('#rawView img').getAttribute('src')!==a);
      await click('#proofCompare');assert.ok(await g('#rawView img').getAttribute('src')===a);
      if(id==='zed')await shot('zed-actual');
    }
  }
  for(const id of ['opencode','opencode-v1','crush','pi','zed','codex-ide','chatgpt','dsh']){
    await switchTo(id);
    await click('#chooseModel');await g('#modelSheet').waitFor();
    if(id.startsWith('opencode'))assert.match(await g('#modelSheet button[aria-pressed=true]').innerText(),/Big Pickle/);
    if(id==='zed')assert.equal(await g('#modelSheet button[aria-pressed=true]').count(),0);
    await shot(id);await esc();
  }
  await click('[data-target=codex]');await click('#chooseModel');
  assert.equal(await g('#modelSheet button[aria-pressed=true]').count(),1);
  const pickers=await g('.modelRow').count();assert.ok(pickers>=2);
  await g('.modelSearch').fill('missing-test');
  assert.equal(await g('.modelRow:visible').count(),0);
  await g('.modelSearch').fill('');await g('.modelRow').nth(1).click();
  await click('[data-pane=parts]');
  await g('#partChoice').selectOption('modelPanel');
  await g('[data-part=background]').fill('#662288');
  assert.ok(await g('#modelSheet').isVisible());
  assert.equal(await g('#modelSheet').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(102, 34, 136)');
  await shot('models');
  await click('[data-pane=palette]');await esc();
  await click('#petOpen');await g('#petName').fill('Star');
  assert.equal(await g('#petMotion option').count(),9);
  await g('#petMotion').selectOption('3');await shot('pet');
  const pet=members(await download('#petZip'));
  const manifest=Object.keys(pet).find(k=>k.endsWith('/pet.json'));
  const spec=JSON.parse(pet[manifest]);
  assert.equal(spec.displayName,'Star');
  const webp=pet[spec.id+'/'+spec.spritesheetPath];
  assert.deepEqual(await p.evaluate(async data=>{
    const img=new Image();img.src='data:image/webp;base64,'+data;await img.decode();
    return [img.naturalWidth,img.naturalHeight];
  },webp.toString('base64')),[1536,1872]);
  await g('#petIconFile').setInputFiles({name:'badge.png',mimeType:'image/png',buffer:pet['icon.png']});
  await p.waitForFunction(()=>document.querySelector('#petStudio .petStage canvas').width===192);
  await click('#petApply');await g('#petBadge').waitFor();
  await click('#aim');
  assert.equal(await g('[data-dest]').count(),45);
  await click('[data-dest=cursor]');await click('[data-dest=dsh]');await shot('plan');
  await click('#saveTargets');await click('[data-target=pi]');
  await click('#export');
  assert.equal(await g('#manifestPreview>div').count(),3);
  assert.equal(await g('#wantPet').isChecked(),false);
  await shot('bundle');
  const pack=members(await download('#saveBatch'));
  const index=JSON.parse(pack['index.json']);
  assert.deepEqual(Object.keys(index.targets),['codex','cursor','dsh']);
  assert.equal(index.extras.length,2);
  for(const t of Object.values(index.targets))for(const file of t.paths)assert.ok(pack[file]);
  assert.ok(index.targets.cursor.paths.some(f=>f.endsWith('.vsix')));
  assert.match(pack[index.targets.cursor.paths[0]].toString().toLowerCase(),/quickinput\.background.*662288/);
  await click('#wantScene');await click('#wantPet');
  const full=members(await download('#saveBatch'));
  const project=JSON.parse(full['shared/TintShell.scene.json']);
  assert.ok(Object.keys(full).some(k=>k.startsWith('pets/')));
  assert.deepEqual(project.destinations,['codex','cursor','dsh']);
  assert.equal(project.pet.image,'data:image/png;base64,'+pet['icon.png'].toString('base64'));
  require('../scene.cjs').prepareScene('test',project);
  await click('#routeOpen');await click('[data-dest=codex]');await click('[data-dest=dsh]');await click('#saveTargets');
  assert.equal(await g('#formats').inputValue(),'vscode-settings');
  await esc();await click('#export');assert.equal(await g('#manifestPreview>div').count(),3);
  await esc();await p.reload();
  await g('#projectFile').setInputFiles({name:'project.json',mimeType:'application/json',buffer:full['shared/TintShell.scene.json']});
  await g('#petBadge').waitFor();assert.match(await g('#aim').innerText(),/\+2/);
  await click('#petOpen');await click('#petSticker');
  await g('.decal').first().waitFor();
  await click('#language');
  for(const w of [320,390,800,1280]){
    await p.setViewportSize({width:w,height:790});
    for(const s of ['#aim','#petOpen','#export','#proofOpen']){
      await click(s);
      const overflow=await p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].filter(d=>d.scrollWidth>d.clientWidth+1||d.offsetWidth>innerWidth+1).map(d=>d.id));
      assert.deepEqual(overflow,[],s+' @ '+w+' '+overflow);
      if(w===390)await shot('mobile-'+s.slice(1));
      await esc();
    }
  }
  assert.deepEqual(errors,[]);
  console.log('OK: 40 evidence pages, model menu, native mappings, pet motion, custom art, 45 destinations, ZIP, remix and narrow dialogs.');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome',headless:true,args:['--disable-extensions','--disable-sync','--disable-background-networking']});
  try{await run(b);}finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
