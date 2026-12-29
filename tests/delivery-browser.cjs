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
  p.setDefaultTimeout(5000);
  const g=s=>p.locator(s),click=s=>g(s).click(),esc=()=>p.keyboard.press('Escape');
  const download=async()=>{
    const [file]=await Promise.all([p.waitForEvent('download'),click('#packageSave')]);
    return fs.readFile(await file.path());
  };
  await p.goto(pathToFileURL(path.resolve(__dirname,'../dist/TintShell.html')).href);
  await click('#proofOpen');
  for(const name of ['pi','vscode','live','dsh','dsh2']){
    await click('[data-proof='+name+']');
    assert.ok(await g('#proofImage').evaluate(async el=>{await el.decode();return el.naturalWidth>=1000;}));
  }
  await esc();await click('#nativeView');
  const ids=await p.evaluate(()=>Object.keys(TintFormats.profiles));
  assert.equal(ids.length,38);
  for(const id of ids){
    await click('#allAgents');await click('[data-agent='+id+']');
    assert.equal(await g('#simControls').isVisible(),false);
    await click('#useTheme');
    assert.ok(await g('#steps li').count()>=2,id);
    assert.ok((await g('#packageTitle').innerText()).length>1);
    await esc();
  }
  await click('#designView');await click('[data-target=claude]');
  await click('[data-pane=parts]');await click('#pick');await click('.tt-user');
  await g('[data-part=background]').fill('#3456ab');
  await g('[data-part=radius]').fill('27');
  await click('#nativeView');
  assert.equal(await g('.tt-user').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(52, 86, 171)');
  assert.notEqual(await g('.tt-user').evaluate(el=>getComputedStyle(el).borderRadius),'27px');
  await click('#useTheme');
  const theme=JSON.parse(await download());
  assert.equal(theme.overrides.userMessageBackground.toLowerCase(),'#3456ab');
  assert.match(await g('#applyReport summary').innerText(),/已映射 1 项，未映射 1 项/);
  await esc();
  await click('#allAgents');await click('[data-agent=cursor]');await click('#useTheme');
  const vsix=members(await download());
  assert.equal(Object.keys(vsix).length,4);
  const vs=JSON.parse(vsix['extension/package.json']);
  assert.ok(!vs.main&&!vs.browser);
  assert.ok(vs.contributes.themes[0].path);
  const [bundle]=await Promise.all([p.waitForEvent('download'),click('#bundleSave')]);
  const archive=members(await fs.readFile(await bundle.path()));
  const manifest=JSON.parse(archive['index.json']);
  assert.equal(Object.keys(manifest.targets).length,21);
  assert.equal(Object.keys(manifest.profiles).length,38);
  for(const {file} of Object.values(manifest.targets))assert.ok(archive[file].length);
  await esc();await click('#designView');await click('[data-target=pi]');
  await click('[data-pane=stickers]');await click('#emoji button:nth-child(2)');
  await g('#stickerFx').selectOption('float');
  await click('#useTheme');await click('[data-pack=wezterm]');
  const pack=members(await download());
  assert.equal(pack['assets/layer-1.gif'].toString('ascii',0,6),'GIF89a');
  assert.equal(pack['assets/wall.png'].toString('ascii',1,4),'PNG');
  assert.match(pack['wezterm.lua'].toString(),/layer-1\.gif/);
  await click('#checkView');
  assert.equal(await g('#canvas.wez .wall').isVisible(),true);
  await g('#encoded span').waitFor();
  assert.ok(await g('#encoded span').evaluate(el=>el.textContent.length>0 && getComputedStyle(el).animationName==='floatSticker'));
  await click('#nativeView');assert.equal(await g('#canvas .decal').isVisible(),false);
  await click('#designView');await click('#motion');await click('#wall');
  await p.setViewportSize({width:360,height:780});
  await click('#useTheme');await click('[data-pack=wezterm]');
  assert.ok(await g('#install').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  const still=members(await download());
  assert.ok(still['assets/layer-1.png']&&!still['assets/wall.png']&&!still['assets/layer-1.gif']);
  assert.deepEqual(errors,[]);
  console.log('OK: real capture references, 38 guides, mapped edits, VSIX, GIF and static WezTerm packages, hidden layer exclusion.');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome',headless:true,args:['--disable-extensions','--disable-sync','--disable-background-networking']});
  try{await run(b);}finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
