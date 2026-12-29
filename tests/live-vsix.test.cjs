'use strict';
// Execute only the generated entry point in a fake, in-memory extension host.
// No installation, external model, shell, client profile or workspace required.
const assert=require('node:assert/strict');
const {test}=require('node:test');
const vm=require('node:vm');
for(const name of ['palette','studio','stickers','zip','live-vsix'])require('../'+name+'.js');
const scene=(change={})=>({
  format:'tintshell-scene-v1',theme:TintPalette.presets[0],target:'codex',scene:'chat',motion:true,
  shown:true,wall:null,parts:{},stickers:[],...change
});
const pixel='data:image/gif;base64,R0lGODlhAQABAIAAAAUEBAAAACwAAAAAAQABAAACAkQBADs=';
const poster='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVQYV2P4DwQACfsD/Q9p3vQAAAAASUVORK5CYII=';
const text='</script><img src=x onerror="bad()">\u2028';
const unpack=doc=>{
  const file=TintLiveVSIX.build(doc);
  assert.equal(file.mime,'application/vsix');
  assert.equal(file.filename,'tintshell-live-chat.vsix');
  const b=Buffer.from(file.content),files={};
  let at=0;
  while(b.readUInt32LE(at)===0x04034b50){
    const length=b.readUInt32LE(at+18),size=b.readUInt16LE(at+26);
    const path=b.toString('utf8',at+30,at+30+size);
    at+=30+size+b.readUInt16LE(at+28);
    files[path]=b.toString('utf8',at,at+length);at+=length;
  }
  return files;
};
const standard=unpack(scene());
const script=standard['extension/extension.js'];

test('the executable VSIX has a fixed, independent identity and a single explicit command',()=>{
  assert.deepEqual(Object.keys(standard),['[Content_Types].xml','extension.vsixmanifest','extension/package.json',
    'extension/extension.js','extension/appearance.json']);
  assert.match(standard['extension.vsixmanifest'],/Microsoft.VisualStudio.Code.ExecutesCode" Value="true"/);
  const p=JSON.parse(standard['extension/package.json']);
  assert.equal(p.name,'live-chat');assert.equal(p.publisher,'tintshell-local');
  assert.equal(p.main,'./extension.js');
  assert.deepEqual(p.activationEvents,['onCommand:tintshell.openLiveChat']);
  assert.deepEqual(p.contributes,{commands:[{command:'tintshell.openLiveChat',category:'TintShell',title:'Open Live Chat'}]});
  assert.doesNotMatch(script,/\b(?:fetch|eval|innerHTML|outerHTML|WebSocket|XMLHttpRequest|localStorage|setState|executeCommand|invokeTool|workspace|child_process|telemetry)\s*[=(.]/);
  assert.doesNotMatch(script,/https?:|require\(['"](?:node:)?(?:fs|http|child_process)/);
});

test('style data and media stay in JSON, isolated from code, manifest, settings and permission state',()=>{
  const video={kind:'video',poster,value:'data:video/webm;base64,GkXfow==',size:18,behind:true,flipY:true};
  const doc=scene({wall:pixel,wallPoster:poster,policy:2,effort:3,origin:'private',key:'DO NOT SHARE',
    theme:{...TintPalette.presets[0],name:'"</script><img>'},
    stickers:[{kind:'text',value:text,fx:'float'},{kind:'image',value:pixel},video],
    parts:{answer:{background:'#AABBCC'},'codex:chat:1.2':{color:'#654321'},'zed:log:1.2':{color:'#221144'},
      permission:{background:'#112233'},slider:{fill:'#332211'}},
    bindings:{'codex:chat:1.2':'answer','zed:log:1.2':'answer'}});
  const out=unpack(doc);
  const json='extension/appearance.json';
  for(const [path,source] of Object.entries(standard))if(path!==json)assert.equal(out[path],source,path);
  const a=JSON.parse(out[json]);
  assert.deepEqual(Object.keys(a),['theme','wall','wallPoster','stickers','parts','motion']);
  assert.equal(a.wall,pixel);assert.equal(a.wallPoster,poster);
  assert.equal(a.stickers[0].value,text);assert.equal(a.stickers[2].value,video.value);assert.equal(a.stickers[2].flipY,true);
  assert.deepEqual(a.parts,{answer:{background:'#AABBCC',color:'#654321'}});
  const hidden=unpack({...doc,shown:false,stickers:[{...video,cover:true}]});
  assert.doesNotMatch(hidden[json],/data:|DO NOT SHARE|private/);
});

test('untrusted scene input cannot introduce links, unchecked styles or an executable image',()=>{
  for(const change of [
    {format:'other'},{wall:'https://example.org/wall'},
    {wall:'data:image/svg+xml;base64,PHN2Zz4='},
    {wall:pixel,wallPoster:'data:text/html;base64,PGI+'},
    {parts:{send:{color:'url(https://example.org)'}}},
    {parts:{input:{font:'url(javascript:1)'}}},
    {stickers:[{kind:'video',value:'file:///secret',poster}]},
    {stickers:[{kind:'image',value:'data:image/svg+xml;base64,PHN2Zz4='}]},
    {stickers:[{kind:'text',value:'x'.repeat(101)}]},
    {stickers:Array(33).fill({kind:'text',value:'many'})}
  ])assert.throws(()=>TintLiveVSIX.build(scene(change)));
});

function mock(language='en'){
  let command,receive,dispose,web,options,panelCount=0;
  const calls=[],posts=[],models=[];
  const vscode={
    env:{language},ViewColumn:{Active:1},
    commands:{registerCommand(id,fn){assert.equal(id,'tintshell.openLiveChat');command=fn;return {dispose(){}};}},
    window:{
      createWebviewPanel(id,title,column,opts){
        assert.equal(id,'tintshell.liveChat');assert.equal(title,'TintShell Live Chat');
        panelCount++;options=opts;
        web={postMessage(msg){posts.push(msg);return Promise.resolve(true);},
          onDidReceiveMessage(fn){receive=fn;return {dispose(){}};}};
        return {webview:web,onDidDispose(fn){dispose=fn;},reveal(){},dispose(){dispose();}};
      },
      async showQuickPick(list){calls.push('choose');return list.at(-1);}
    },
    lm:{async selectChatModels(filter){
      assert.deepEqual(Object.keys(filter),['vendor']);assert.equal(filter.vendor,'copilot');
      calls.push('models');return models;
    }},
    LanguageModelChatMessage:{User(text){return {text};}},
    CancellationTokenSource:class{
      token={isCancellationRequested:false};
      cancel(){this.token.isCancellationRequested=true;}
      dispose(){}
    }
  };
  const sandbox={exports:{},require(id){
    if(id==='vscode')return vscode;
    if(id==='node:crypto')return require(id);
    if(id==='./appearance.json')return JSON.parse(standard['extension/appearance.json']);
    throw Error('Unexpected dependency '+id);
  }};
  vm.runInNewContext(script,sandbox,{timeout:1000});
  sandbox.exports.activate({subscriptions:[]});
  assert.equal(panelCount,0);command();command();assert.equal(panelCount,1);
  return {calls,posts,models,vscode,web,options,receive,dispose};
}
const ready={type:'ready'},send={type:'send',text:' A question ',model:''};

test('CSP limits executable content and activation, drafts and bogus messages cannot request models',async()=>{
  const {receive,options,web,calls,posts}=mock('zh-CN');
  assert.ok(options.enableScripts);
  assert.equal(options.enableCommandUris,false);
  assert.equal(options.enableForms,false);
  assert.equal(options.localResourceRoots.length,0);
  assert.match(web.html,/default-src 'none';.*connect-src 'none'; img-src data:; media-src data:/);
  const nonce=/script-src 'nonce-([^']+)'/.exec(web.html)[1];
  assert.ok(web.html.includes('<script nonce="'+nonce+'">'));
  assert.ok(!mock().web.html.includes(nonce));
  await receive(send);await receive(ready);await receive(ready);
  assert.equal(posts.length,1);assert.equal(posts[0].zh,true);
  for(const value of [null,'send',{},[],{type:'draft',text:'private'}, {...send,text:' '},
    {...send,model:[]},{...send,text:'a'.repeat(32001)},{type:'tool'},{type:'command'}])await receive(value);
  assert.deepEqual(calls,[]);
});

test('first Send selects a model, later calls send only this turn and stream plain text',async()=>{
  const {receive,calls,posts,models}=mock();
  const requests=[];
  const model=(vendor,id)=>({vendor,id,name:id,async sendRequest(messages,options,token){
    calls.push(id);assert.equal(token.isCancellationRequested,false);
    assert.deepEqual(Object.keys(options),[]);
    requests.push(JSON.parse(JSON.stringify(messages)));
    return {text:(async function*(){yield '<b>';yield 'result';})()};
  }});
  models.push(model('copilot','alpha'),model('copilot','beta'),model('other','unexpected'));
  await receive(ready);await receive(send);await receive({...send,model:'alpha',text:'next'});
  assert.deepEqual(requests,[[{text:send.text}],[{text:'next'}]]);
  assert.deepEqual(calls,['models','choose','beta','models','alpha']);
  assert.deepEqual(posts.filter(p=>p.type==='delta').map(p=>p.text),['<b>','result','<b>','result']);
  assert.equal(posts.at(-1).reason,'');
});

test('no model, consent denied, model failure and cancellation are explicit, with provider details withheld',async()=>{
  const {receive,posts,models,vscode}=mock();
  await receive(ready);await receive(send);
  assert.equal(posts.at(-1).reason,'missing');
  models.push({vendor:'copilot',name:'demo',id:'demo',async sendRequest(){throw Error('private provider data');}});
  await receive(send);assert.equal(posts.at(-1).reason,'failed');
  vscode.window.showQuickPick=async()=>undefined;
  await receive(send);assert.equal(posts.at(-1).reason,'cancelled');
  vscode.lm.selectChatModels=async()=>{throw Object.assign(Error('private data'),{code:'NoPermissions'});};
  await receive(send);assert.equal(posts.at(-1).reason,'denied');
  assert.doesNotMatch(JSON.stringify(posts),/private/);
});

test('duplicate Send, Stop, and panel disposal are safe during model discovery and streaming',async()=>{
  const {receive,vscode,posts,calls,models,dispose}=mock();
  await receive(ready);
  let unblock;
  const first=vscode.lm.selectChatModels;
  vscode.lm.selectChatModels=()=>new Promise(ok=>{unblock=ok;calls.push('blocked');});
  const before=receive(send);
  await receive(send);await receive({type:'stop'});unblock([]);await before;
  assert.deepEqual(calls,['blocked']);assert.equal(posts.at(-1).reason,'cancelled');
  vscode.lm.selectChatModels=first;
  let observed;
  const started=new Promise(ok=>{observed=ok;});
  models.push({vendor:'copilot',name:'demo',id:'demo',async sendRequest(m,o,token){
    return {text:(async function*(){
      yield 'first';observed(token);await new Promise(ok=>{unblock=ok;});yield 'late';
    })()};
  }});
  const pending=receive(send),token=await started;
  dispose();assert.equal(token.isCancellationRequested,true);
  unblock();await pending;
  assert.equal(posts.at(-1).text,'first');
});
