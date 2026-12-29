'use strict';
// Hosted workflow only. Fresh, credential-free environment and loopback-only
// namespace. The UI is DSH's own Web app with an extracted local bundle.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {spawn,execFileSync}=require('node:child_process');
const {setTimeout:delay}=require('node:timers/promises');
const {GITHUB_ACTIONS,RUNNER_ENVIRONMENT,RUNNER_TEMP,RUNNER_OS,HOME}=process.env;
if(process.platform!=='linux'||GITHUB_ACTIONS!=='true'||RUNNER_ENVIRONMENT!=='github-hosted'||
   RUNNER_OS!=='Linux'||!RUNNER_TEMP||!path.isAbsolute(RUNNER_TEMP)||process.getuid()===0)
  throw Error('Only run via dsh.yml on a GitHub-hosted Linux runner');
assert.deepEqual(Object.keys(require('node:os').networkInterfaces()),['lo']);
const root=path.join(RUNNER_TEMP,'dsh-check'),work=path.join(root,'work'),proof=path.join(root,'proof');
assert.equal(HOME,path.join(root,'home'));
const {chromium}=require(path.join(root,'node_modules/playwright-core'));
const dsh=path.join(root,'node_modules/@deepseek-ai/dsh');
const version=JSON.parse(fs.readFileSync(path.join(dsh,'package.json'),'utf8')).version;
assert.equal(version,'0.4.0-rc.2');
const cli=path.join(dsh,'lib/bin.js');
const env={PATH:process.env.PATH,LANG:'C.UTF-8',HOME,DSH_HOME:path.join(HOME,'harness'),
  DSH_AGENTS_HOME:path.join(HOME,'local-agents'),DSH_TELEMETRY_DISABLED:'1',NO_COLOR:'1'};
const run=(file,args,input)=>execFileSync(file,args,{input,encoding:'utf8',cwd:work,env,timeout:60000,maxBuffer:16*1024*1024});
const clean=text=>String(text).replace(/https?:\/\/[^\s"'<>]+/gi,'[url]').replace(/[\w-]{40,}/g,'[redacted]');
function prepare(){
  // Exercise the public CLI with fixed project fixtures, then install the
  // exact, unmodified archive into the temporary profile's local dependencies.
  const pack=path.resolve(__dirname,'..','cli.cjs');
  const doc=JSON.parse(run(process.execPath,[pack,'scene','aurora-station']));
  require('../reaction.js');
  doc.reaction=TintReaction.preset(true);doc.reaction.value=0;
  const file=JSON.parse(run(process.execPath,[pack,'--lang','en','make','dsh'],JSON.stringify(doc)));
  assert.equal(file.filename,'tintshell-dsh.zip');
  assert.equal(file.encoding,'base64');
  const zip=path.join(root,file.filename);
  fs.writeFileSync(zip,Buffer.from(file.content,'base64'));
  run(process.execPath,[cli,'web','--dump-config']);
  const profile=path.join(env.DSH_HOME,'profiles/web');
  const manifest=path.join(profile,'package.json');
  const profileData=JSON.parse(fs.readFileSync(manifest,'utf8'));
  const slot=path.join(profile,'node_modules','tintshell-dsh');
  fs.mkdirSync(slot,{recursive:true});
  run('unzip',['-q',zip,'-d',slot]);
  const plugin=JSON.parse(fs.readFileSync(path.join(slot,'package.json'),'utf8'));
  assert.equal(plugin.name,'tintshell-dsh');
  assert.equal(plugin.dsh.client.platform,'web');
  profileData.dependencies={...profileData.dependencies,[plugin.name]:plugin.version};
  profileData.dsh.profile.bundles.push(plugin.name);
  fs.writeFileSync(manifest,JSON.stringify(profileData,null,2));
  const config=run(process.execPath,[cli,'web','--dump-config']);
  if(!config.includes(plugin.name))throw Error('DSH did not apply the plugin bundle patch');
  console.log('DeepSeek Harness Web',version,'accepted the TintShell bundle.');
}
async function proofRun(){
  prepare();
  const server=spawn(process.execPath,[cli,'web','--no-open','--host','127.0.0.1','--port','3080'],
    {cwd:work,env,stdio:['ignore','pipe','pipe']});
  let logs='',browser,page,ready;
  const append=chunk=>{
    logs=(logs+String(chunk)).slice(-60000);
    const url=logs.match(/dsh web: (http:\/\/[^\s]+)/)?.[1];
    if(url&&url.includes('token='))ready=url;
  };
  server.stdout.on('data',append);server.stderr.on('data',append);
  try{
    for(let i=0;!ready&&i<900&&server.exitCode==null;i++)await delay(100);
    if(!ready)throw Error('No temporary DSH launch URL');
    assert.equal(new URL(ready).origin,'http://127.0.0.1:3080');
    browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-extensions','--disable-sync','--disable-background-networking']});
    page=await browser.newPage({locale:'en-US',viewport:{width:1440,height:940},reducedMotion:'no-preference'});
    page.on('pageerror',err=>console.warn('Page warning:',clean(err.message).slice(0,250)));
    page.on('console',msg=>{if(msg.type()==='error')console.warn('Console:',clean(msg.text()).slice(0,230));});
    page.setDefaultTimeout(9000);
    await page.goto(ready,{waitUntil:'domcontentloaded',timeout:30000});
    const dock=page.locator('[data-tintshell-dock]').first();
    const slider=dock.locator('input[type=range]');
    // The dock is session-scoped. Like upstream connectFreshWorkspace,
    // choose an empty directory in this fresh test home without a prompt.
    const sample=path.join(HOME,'TintShell');
    fs.mkdirSync(sample);
    let connected=false;
    for(let i=0;i<48;i++){
      const dismiss=page.getByRole('dialog').getByRole('button',{name:/^(Continue|Skip|Skip for now|Maybe later|Not now|Got it|Close|Later|Dismiss)$/i}).first();
      if(await dismiss.isVisible()){
        await dismiss.click({timeout:1500}).catch(()=>{});
        await delay(400);
      }else if(!connected&&!await slider.isVisible()&&await page.getByRole('button',{name:'Add workspace',exact:true}).first().isVisible()){
        const add=page.getByRole('button',{name:'Add workspace',exact:true}).first();
        await add.click();
        const dialog=page.getByRole('dialog',{name:'Select folder'});
        await dialog.getByRole('button',{name:'Edit path'}).click();
        const field=dialog.getByRole('textbox',{name:'Edit path'});
        await field.fill(sample);
        await field.press('Enter');
        await dialog.getByRole('button',{name:'Open',exact:true}).click();
        connected=true;
        console.log('Selected the temporary empty workspace.');
        await delay(550);
      }else if(await slider.isVisible()){
        try{await slider.click({trial:true,timeout:600});break;}catch{}
      }
      await delay(350);
    }
    await slider.waitFor({state:'visible'});
    const snap=async (name,value)=>{
      await page.waitForFunction(v=>document.querySelector('[data-tintshell-dock] input[type=range]')?.value===v,value);
      const state=await dock.evaluate(async el=>{
        const image=el.querySelector('img');
        if(image)await image.decode();
        // The label can have a fixed user-selected text color. The track is
        // the actual step accent, independent of the label's typography.
        const track=el.querySelector('input[type=range]');
        return {label:el.querySelector('strong').textContent,wall:image?.src,accent:getComputedStyle(track).accentColor};
      });
      assert.ok(state.wall?.startsWith('data:image/'));
      await page.screenshot({path:path.join(proof,'dsh-'+name+'.png')});
      console.log(name, state.label, state.accent);
      return state;
    };
    await slider.scrollIntoViewIfNeeded();
    await slider.click({trial:true});
    const before=await snap('before','0');
    const box=await slider.boundingBox();
    assert.ok(box&&box.width>35);
    const y=box.y+box.height/2;
    await page.mouse.move(box.x+5,y);
    await page.mouse.down();
    await page.mouse.move(box.x+box.width-2,y,{steps:16});
    await page.mouse.up();
    const after=await snap('after','3');
    assert.ok(before.wall!==after.wall,'Expected a change of wallpaper');
    assert.equal(before.label,'Low tide');assert.equal(after.label,'Daybreak');
    assert.equal(before.accent,'rgb(122, 203, 255)');
    assert.equal(after.accent,'rgb(255, 187, 119)');
    fs.writeFileSync(path.join(proof,'result.json'),JSON.stringify({version,from:before.label,to:after.label,promptsSubmitted:0,fixture:'aurora-station'},null,2));
    console.log('Verified the local plugin in DSH Web. No prompts submitted.');
  }catch(error){
    console.error(clean(logs).slice(-4200));
    if(page){
      console.error(clean(await page.locator('body').innerText({timeout:2000}).catch(()=>'' )).slice(0,900));
      console.error(clean(await page.locator('body').ariaSnapshot({timeout:2000}).catch(()=>'' )).slice(0,1900));
      // The address bar and server launch URL never belong in the proof.
      if(!page.url().includes('token='))await page.screenshot({path:path.join(proof,'diagnostic.png')}).catch(()=>{});
    }
    throw error;
  }finally{
    if(browser)await browser.close();
    if(server.exitCode==null)server.kill('SIGTERM');
  }
}
proofRun().catch(error=>{console.error(clean(error.message).slice(-1200));process.exitCode=1;});
