'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {members, action} = require('./web-skin-browser.cjs');
for (const file of ['palette','studio','stickers','zip','web-skin']) require('../'+file+'.js');

const gif = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
const project = () => ({
  format:'tintshell-scene-v1',theme:TintPalette.presets[0],motion:true,shown:true,wall:gif,
  stickers:[{kind:'text',value:'</script><em>hello</em>',ink:'#cceeff',fx:'swing',opacity:85}],
  parts:{code:{color:'#CCBB44',font:'mono'},input:{background:'#683912',radius:12},slider:{fill:'#14acfc'}},
  policy:2,effort:3,origin:'test-origin'
});
const build = (doc=project()) => members(TintWebSkin.build(doc).content);
const sites = ['https://chatgpt.com','https://claude.ai','https://gemini.google.com','https://copilot.microsoft.com'];

test('MV3 manifest scopes decorative shell to four origins and has no automatic access', () => {
  const files = build();
  const manifest=JSON.parse(files['manifest.json']);
  assert.equal(manifest.manifest_version,3);
  assert.deepEqual(manifest.permissions,['activeTab','scripting']);
  for(const key of ['host_permissions','optional_permissions','content_scripts','externally_connectable','update_url']) {
    assert.ok(!Object.hasOwn(manifest,key));
  }
  assert.deepEqual(manifest.web_accessible_resources,[{resources:['layer.html'],matches:sites.map(s=>s+'/*')}]);
  assert.match(manifest.content_security_policy.extension_pages,/connect-src 'self'/);
  assert.doesNotMatch(files['layer.html'].toString(),/data:|<script>|https?:|media\/|onload=/);
  assert.ok(files[manifest.background.service_worker]);
});

test('the ZIP has local assets, inert text and only the visual parts of a scene', () => {
  const doc=project();
  const output=TintWebSkin.build(doc);
  assert.ok(output.content instanceof Uint8Array);
  assert.equal(output.mime,'application/zip');
  assert.deepEqual(TintWebSkin.build(doc),output);
  const files=members(output.content), data=JSON.parse(files['layers.json']);
  assert.equal(data.layers[1].value,doc.stickers[0].value);
  assert.equal(data.layers[1].fx,'swing');
  assert.equal(files[data.layers[0].value].toString('base64'),gif.split(',')[1]);
  for(const name of ['theme.css','layer.html','layer.css','worker.js','layer.js','layers.json']) {
    const text=files[name].toString();
    assert.doesNotMatch(text,/test-origin|effort|policy|#14acfc|\.innerHTML|\.innerText|document\.cookie|localStorage|window\.parent|\.postMessage|XMLHttpRequest|WebSocket|eval\(/);
    if(name!=='layers.json')assert.ok(!text.includes(doc.stickers[0].value));
  }
  const css=files['theme.css'].toString();
  assert.match(css,/color:#CCBB44!important/);
  assert.match(css,/border-radius:12px!important/);
  assert.match(css,/pointer-events:none!important/);
  assert.doesNotMatch(css,/url\(|@import/);
  const hidden=build({...doc,shown:false,motion:false,wallPoster:gif});
  assert.equal(JSON.parse(hidden['layers.json']).motion,false);
  assert.equal(Object.keys(hidden).some(name=>name.startsWith('media/')),false);
});

test('embedded preset artwork and image/video stickers use internal filenames', () => {
  const doc=project(), key=doc.theme.id, original=TintPalette.art[key];
  try{
    TintPalette.art[key]='data:image/svg+xml;base64,'+Buffer.from('<svg></svg>').toString('base64');
    const image='data:image/png;base64,QUJDRA==';
    const stickers=[
      {kind:'image',value:gif,poster:image,flipX:true},
      {kind:'video',value:'data:video/mp4;base64,QUJDRA==',behind:true,cover:true,poster:image}
    ];
    const files=build({...doc,wall:null,stickers});
    const {layers}=JSON.parse(files['layers.json']);
    assert.deepEqual(layers.map(s=>s.value),['media/1.svg','media/2.mp4','media/4.gif']);
    assert.equal(layers[1].cover,true);
    assert.equal(layers[2].flipX,true);
    assert.ok(files[layers[1].poster]);
    assert.ok(files[layers[2].poster]);
  } finally {TintPalette.art[key]=original;}
});

test('rejects non-project input, remote layers, untrusted vectors and arbitrary CSS', () => {
  const evil='https://example.invalid/x';
  for(const change of [
    {format:'other'}, {wall:evil}, {wall:'data:image/svg+xml;base64,QQ=='}, {wallPoster:evil},
    {stickers:[{kind:'image',value:evil}]},{stickers:[{kind:'video',value:evil}]},
    {parts:{input:{color:'red;display:none'}}},{parts:{ask:{font:'url('+evil+')'}}}
  ]) assert.throws(()=>build({...project(),...change}));
});

test('the worker allows only exact HTTPS hosts after an explicit click',async()=>{
  const calls=[];
  const click=action(build(),{
    async executeScript(request){calls.push(request);return [{documentId:'doc1',result:true}];},
    async insertCSS({target}){calls.push(target);}
  });
  for(const url of [undefined,'file:///local','chrome://extensions','http://chatgpt.com/',
    'https://chatgpt.com:8443/','https://chatgpt.com.example.invalid/','https://chatgpt.com@evil.invalid/',
    'blob:https://chatgpt.com/abcd','https://www.claude.ai/']){
    assert.equal(await click(url),'?');
  }
  assert.deepEqual(calls,[]);
  for(const host of sites){
    assert.equal(await click(host+'/private?test=1'),'ON');
    const [script,css]=calls.splice(0);
    assert.equal(script.world,'ISOLATED');
    assert.deepEqual([...script.args],[host,false]);
    assert.deepEqual([...script.target.frameIds],[0]);
    assert.deepEqual([...css.documentIds],['doc1']);
    assert.equal(css.tabId,script.target.tabId);
  }
});

test('the worker rolls back its own frame on stylesheet failure',async()=>{
  const calls=[];
  const click=action(build(),{
    async executeScript({args}){calls.push(args[1]);return [{documentId:'one',result:!args[1]}];},
    async insertCSS(){throw Error('Unavailable');}
  });
  assert.equal(await click(sites[0]),'!');
  assert.deepEqual(calls,[false,true]);
});
