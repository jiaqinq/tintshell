'use strict';
// Only the hosted workflow can use this probe. The online phase invokes the
// official Visual Studio Code installer CLI, never the editor or a chat UI.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const {execFileSync,spawn}=require('node:child_process');
const {setTimeout:delay}=require('node:timers/promises');
const {GITHUB_ACTIONS,RUNNER_ENVIRONMENT,RUNNER_OS,RUNNER_TEMP:tmp}=process.env;
if(process.platform!=='linux'||GITHUB_ACTIONS!=='true'||RUNNER_ENVIRONMENT!=='github-hosted'||
   RUNNER_OS!=='Linux'||!tmp||!path.isAbsolute(tmp)||process.getuid()===0)
  throw Error('Restricted to the GitHub-hosted Ubuntu workflow');
const groups={
  first:['codex-ide','claude-ide','gemini-assist','amazon-q','augment'],
  second:['vscode-agent','copilot','cline','kilo','roo','continue']
};
const ids={
  'codex-ide':'OpenAI.chatgpt','claude-ide':'Anthropic.claude-code',
  'gemini-assist':'Google.geminicodeassist','amazon-q':'AmazonWebServices.amazon-q-vscode',
  augment:'augment.vscode-augment','vscode-agent':null,copilot:'GitHub.copilot-chat',
  cline:'saoudrizwan.claude-dev',kilo:'KiloCode.kilo-code',roo:'RooVeterinaryInc.roo-cline',
  continue:'Continue.continue'
};
const archive='https://github.com/RooCodeInc/Roo-Code/releases/download/v3.54.0/roo-cline-3.54.0.vsix';
const code='/usr/bin/code';
const [mode,key]=process.argv.slice(2);
const proof=path.join(tmp,'proof');
if(mode==='list'){
  for(const id of groups[process.env.GROUP])if(['all',id].includes(process.env.ONLY))console.log(id);
  process.exit(0);
}
function read(file){return JSON.parse(fs.readFileSync(file,'utf8'));}
function write(file,data){fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');}
if(mode==='report'){
  const rows=fs.readFileSync(path.join(tmp,'cases'),'utf8').trim().split(/\s+/).filter(Boolean);
  let count=0;
  for(const id of rows){
    assert.ok(Object.hasOwn(ids,id));
    const file=path.join(proof,id+'.json');
    const row=fs.existsSync(file)?read(file):{result:'missing'};
    console.log(id,row.version||'-',row.result,'activation:',row.activationLog||false,'palette:',row.themePixels||0);
    if(['panel-and-theme','native-chat-and-theme','copilot-welcome-and-theme'].includes(row.result))count++;
    else console.warn('::warning::'+id+' — '+row.result);
  }
  console.log(count+'/'+rows.length+' profiles with a rendered view and theme evidence');
  if(count!==rows.length)process.exitCode=1;
  process.exit();
}
assert.ok(['prepare','render'].includes(mode)&&Object.hasOwn(ids,key));
const dir=path.join(tmp,'probe-'+key),user=path.join(dir,'profile'),ext=path.join(dir,'extensions');
const home=path.join(dir,'home'),out=path.join(proof,key+'.json');
const base=['--user-data-dir',user,'--extensions-dir',ext];
const env={PATH:process.env.PATH,LANG:'C.UTF-8',HOME:home,XDG_CONFIG_HOME:path.join(home,'config'),
  XDG_CACHE_HOME:path.join(home,'cache'),XDG_DATA_HOME:path.join(home,'data'),XDG_RUNTIME_DIR:path.join(home,'run')};
const id=ids[key],native=key==='vscode-agent',chat=native||key==='copilot';
const result=mode==='render'?read(out):{
  profile:key,editor:'1.151.1',extension:id,source:native?'built-in':key==='roo'?archive:
    'https://marketplace.visualstudio.com/items?itemName='+id,
  capture:'fresh editor profile, loopback only, no sign-in or messages',result:'not-installed'
};
const run=(file,args,timeout=30000)=>execFileSync(file,args,{
  cwd:dir,env,encoding:'utf8',timeout,maxBuffer:8*1024*1024,stdio:['ignore','pipe','pipe']});
const command=p=>run(code,[...base,...p],65000);
function fail(stage,err){
  const text=String(err.stderr||'')+' '+String(err.stdout||'')+' '+String(err.message||'');
  result.result=stage;
  result.reason=/not found|404/i.test(text)?'not-found':/certificate|signature/i.test(text)?'verification':
    /network|ENOTFOUND|ECONN|socket/i.test(text)?'network':/timed? ?out|timeout/i.test(text)?'timeout':'failed';
  console.warn(key,String(err.message).split('\n')[0].replace(/https?:\S+|[\w-]{40,}/g,'[redacted]').slice(0,150));
  write(out,result);
  console.warn('::warning::'+key+' '+stage+' '+result.reason);
}
function prepare(){
  for(const sub of [dir,ext,home,env.XDG_CONFIG_HOME,env.XDG_CACHE_HOME,env.XDG_DATA_HOME,env.XDG_RUNTIME_DIR,path.join(user,'User')])
    fs.mkdirSync(sub,{recursive:true,mode:0o700});
  // No workspace, files or authorization prompts. Use an empty window and
  // VS Code's own new Untitled editor for the synthetic TypeScript buffer.
  const cli=path.resolve(__dirname,'../cli.cjs');
  const doc=run(process.execPath,[cli,'--lang','en','create','dusk']);
  const theme=JSON.parse(execFileSync(process.execPath,[cli,'make','vsix'],{cwd:dir,env,input:doc,encoding:'utf8'}));
  const vsix=path.join(dir,'theme.vsix');
  fs.writeFileSync(vsix,Buffer.from(theme.content,'base64'));
  const chosen=JSON.parse(run('unzip',['-p',vsix,'extension/package.json'])).contributes.themes[0].id;
  write(path.join(user,'User/settings.json'),{
    'workbench.startupEditor':'none','workbench.tips.enabled':false,'workbench.welcomePage.walkthroughs.openOnInstall':false,
    'window.title':'TintShell','window.menuBarVisibility':'hidden','editor.fontSize':18,
    'files.defaultLanguage':'typescript','workbench.secondarySideBar.defaultVisibility':chat?'visible':'hidden',
    'editor.minimap.enabled':false,'editor.semanticHighlighting.enabled':false,'telemetry.telemetryLevel':'off',
    'update.mode':'none','extensions.autoCheckUpdates':false,'extensions.autoUpdate':false,'chat.disableAIFeatures':false,
    'workbench.colorTheme':chosen
  });
  try{
    result.editor=command(['--version']).trim().split('\n')[0];
    assert.equal(result.editor,'1.151.1');
    command(['--install-extension',vsix]);
    // Copilot Chat ships inside the official desktop package since 1.116.
    let bundled;
    if(key==='copilot'){
      const builtins='/usr/share/code/resources/app/extensions';
      for(const folder of fs.readdirSync(builtins)){
        const file=path.join(builtins,folder,'package.json');
        if(!fs.existsSync(file))continue;
        const pkg=read(file);
        if((pkg.publisher+'.'+pkg.name).toLowerCase()===id.toLowerCase()){
          bundled=pkg;
          result.source='bundled with Microsoft VS Code '+result.editor;
          break;
        }
      }
    }
    if(id&&!bundled){
      if(key==='roo'){
        // Retired product. Use only the publisher's archived release.
        const asset=path.join(dir,'roo-cline-3.54.0.vsix');
        run('curl',['-fsSL','--retry','2','--max-time','100',archive,'-o',asset],130000);
        command(['--install-extension',asset]);
      }else command(['--install-extension',id]);
    }
    const installed=command(['--list-extensions','--show-versions']).trim().split('\n');
    assert.ok(installed.some(x=>x.startsWith('tintshell-local.theme-')));
    result.themeId=chosen;
    const entry=id?installed.find(x=>x.toLowerCase().startsWith(id.toLowerCase()+'@')):null;
    if(id&&!entry&&!bundled)throw Error('Extension not found');
    result.version=bundled?.version||(entry?entry.split('@')[1]:result.editor);
    let views={},containers=[],commands=[];
    if(id){
      const found=fs.readdirSync(ext,{withFileTypes:true}).find(item=>item.isDirectory()&&
        item.name.toLowerCase().startsWith(id.toLowerCase()+'-'+result.version));
      if(!found&&!bundled)throw Error('No package');
      const pkg=bundled||read(path.join(ext,found.name,'package.json'));
      assert.equal((pkg.publisher+'.'+pkg.name).toLowerCase(),id.toLowerCase());
      assert.equal(pkg.version,result.version);
      result.engine=pkg.engines?.vscode;
      const c=pkg.contributes||{};
      containers=Object.values(c.viewsContainers||{}).flat().map(v=>v.id);
      views=c.views||{};
      commands=[c.commands||[]].flat().map(v=>v.command);
    }
    const safe=s=>typeof s==='string'&&/^[\w.-]{1,110}$/.test(s);
    result.containers=containers.filter(safe);
    result.views=Object.values(views).flat().filter(Boolean).map(v=>v.id).filter(safe);
    result.entrypoints=commands.filter(s=>safe(s)&&/open|show|focus/i.test(s)&&/side|view|panel|chat|editor/i.test(s)).slice(0,20);
    const open=[];
    // Only focus declared views and the built-in Chat pane. Never run a
    // vendor-specific command that could submit a message or start login.
    if(chat)open.push('workbench.action.chat.open');
    else{
      for(const container of result.containers)if(!/outline|reference|transformation|sessions|console/i.test(container))
        open.push('workbench.view.extension.'+container);
      for(const view of result.views)if(!/outline|reference|transformation|sessions|console|security|notifications|auth/i.test(view))
        open.push(view+'.focus');
    }
    result.actions=open.slice(0,5);
    const sample='// TintShell - Dusk\n\nfunction greet(name: string) {\n  return "Hello, " + (name || "World") + "!";\n}\n\nconsole.log(greet("TintShell"));\n';
    write(path.join(user,'User/keybindings.json'),[
      {key:'ctrl+shift+f6',command:'workbench.action.files.newUntitledFile'},
      {key:'ctrl+shift+f7',command:'editor.action.insertSnippet',args:{snippet:sample},
        when:'editorTextFocus && resourceScheme == untitled && !editorReadonly'},
      ...result.actions.map((command,i)=>({key:'ctrl+shift+f'+(8+i),command}))
    ]);
    result.result='installed';write(out,result);
    fs.writeFileSync(path.join(dir,'prepared'),'');
    console.log(key,result.version,'installed',result.containers,result.views.slice(0,8));
  }catch(err){fail('install-failed',err);}
}

async function render(){
  assert.equal(process.env.HOME,home);
  assert.deepEqual(Object.keys(os.networkInterfaces()),['lo']);
  Object.assign(env,{DISPLAY:process.env.DISPLAY,XAUTHORITY:process.env.XAUTHORITY});
  const chromium=require(path.join(tmp,'automation/node_modules/playwright-core')).chromium;
  const start=(file,args)=>spawn(file,args,{cwd:dir,env:{...env,DISPLAY:process.env.DISPLAY,XAUTHORITY:process.env.XAUTHORITY},
    stdio:'ignore'});
  const manager=start('openbox',[]);
  await delay(500);
  const child=start(code,[...base,'--disable-gpu','--new-window','--skip-welcome','--skip-release-notes',
    '--remote-debugging-address=127.0.0.1','--remote-debugging-port=9271']);
  let browser;
  try{
    for(let i=0;i<45&&!browser;i++){
      await delay(500);
      browser=await chromium.connectOverCDP('http://127.0.0.1:9271',{timeout:2200}).catch(()=>null);
    }
    if(!browser)throw Error('Editor connection timeout');
    let page;
    for(let n=0;n<40&&!page;n++){
      page=browser.contexts().flatMap(c=>c.pages()).find(p=>/workbench.*\.html/.test(p.url()));
      if(!page)await delay(500);
    }
    if(!page)throw Error('Editor window not found');
    page.setDefaultTimeout(10000);
    await page.locator('.monaco-workbench').first().waitFor();
    await page.bringToFront();
    await delay(1900);
    run('xdotool',['key','--clearmodifiers','alt+F10']);
    await delay(2600);
    await page.keyboard.press('Control+Shift+F6');
    await delay(800);
    await page.keyboard.press('Control+Shift+F7');
    await delay(850);
    result.result='editor-open';
    const inspect=()=>page.evaluate(({containers,views,chat})=>{
      const visible=node=>!!node&&node.getClientRects().length>0&&getComputedStyle(node).visibility!=='hidden';
      const visibleIds=Array.from(document.querySelectorAll('.part.sidebar [id],.part.auxiliarybar [id],.part.panel [id]'))
        .filter(visible).map(n=>n.id);
      const match=visibleIds.filter(value=>containers.some(id=>value==='workbench.view.extension.'+id||value===id)||views.includes(value));
      const workbench=document.querySelector('.monaco-workbench');
      const pane=Array.from(document.querySelectorAll('.part.sidebar .composite,.part.auxiliarybar .composite,.part.panel .composite'))
        .filter(visible).map(n=>n.id).filter(value=>/^[\w.-]{1,110}$/.test(value));
      const chatPane=chat&&visibleIds.some(value=>/workbench\.(view|panel)\..*chat/i.test(value))&&
        [...document.querySelectorAll('.interactive-session,.chat-input-container,.chat-viewpane')].some(visible);
      const copilotWelcome=chatPane&&Array.from(document.querySelectorAll('.part.auxiliarybar,.part.panel,.part.sidebar'))
        .some(el=>visible(el)&&/Choose how you want to use Copilot/i.test(el.innerText));
      return {match,pane,chatPane,copilotWelcome,editorBackground:getComputedStyle(workbench).getPropertyValue('--vscode-editor-background').trim(),
        webviews:[...document.querySelectorAll('iframe.webview,iframe[title*="Webview"]')].filter(visible).length};
    },{containers:result.containers,views:result.views,chat});
    let ui=await inspect();
    const opened=()=>ui.match.length||ui.chatPane;
    result.attempts=[];
    for(let i=0;i<result.actions.length&&!opened();i++){
      result.attempts.push(result.actions[i]);
      await page.keyboard.press('Control+Shift+F'+(i+8));
      await delay(i===0?4500:1700);
      ui=await inspect();
    }
    await delay(4400);
    ui=await inspect();
    result.ui=ui;
    const logRoot=path.join(user,'logs');
    const logs=fs.readdirSync(logRoot,{recursive:true}).filter(f=>f.endsWith('/exthost.log'));
    const lines=logs.flatMap(log=>fs.readFileSync(path.join(logRoot,log),'utf8').split('\n'))
      .filter(l=>id&&l.toLowerCase().includes(id.toLowerCase()));
    result.activationLog=lines.some(l=>l.includes('_doActivateExtension'));
    result.activationError=lines.some(l=>/Activat(?:ing|ion).*fail|failed to activate/i.test(l));
    const png=path.join(proof,key+'.png');
    await page.screenshot({path:png,timeout:13000});
    const pixels=run('convert',[png,'-depth','8','-format','%c','histogram:info:-']);
    const count=hex=>Number(pixels.split('\n').find(l=>l.toUpperCase().includes(hex))?.trim().split(':')[0]||0);
    result.themePixels=count('#201E32');
    result.syntaxPixels=count('#FFC6A5');
    const theme=result.themePixels>=500&&ui.editorBackground.toUpperCase()==='#201E32';
    const active=!result.activationError&&result.activationLog;
    result.result=opened()&&theme&&(native||active)?(native?'native-chat-and-theme':'panel-and-theme'):
      key==='copilot'&&ui.copilotWelcome&&theme?'copilot-welcome-and-theme':
      opened()?'view-without-full-proof':active?'activated-view-unverified':'editor-only';
    write(out,result);
    console.log(key,result.version,result.result,ui);
  }finally{
    if(browser)await browser.close().catch(()=>{});
    child.kill();manager.kill();
  }
}
if(mode==='prepare')prepare();
else{
  const timer=setTimeout(()=>{fail('runtime-failed',Error('timeout'));process.exit(2);},75000);
  render().catch(err=>{fail('runtime-failed',err);process.exitCode=1;})
    .finally(()=>{clearTimeout(timer);process.exit(process.exitCode||0);});
}
