// Exercise language changes in memory. No windows, downloads, or client profiles.
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['lang','palette','color','exports','host-exports','editor-exports','cn-agents','terminal-hosts','opencode',
  'more-agents','card','formats','native-parts','vscode-pack','terminal-pack','zip','delivery','install'])require('../'+name+'.js');
const theme={...TintPalette.presets[0],name:'My theme'};

function bundleFiles(){
  const zip=Buffer.from(TintDelivery.bundle(theme).content);
  const files={};
  for(let at=0;zip.readUInt32LE(at)===0x04034b50;){
    const length=zip.readUInt32LE(at+18),size=zip.readUInt16LE(at+26);
    const key=zip.toString('utf8',at+30,at+30+size);
    at+=30+size+zip.readUInt16LE(at+28);
    files[key]=zip.subarray(at,at+length);
    at+=length;
  }
  return files;
}

test('changing language localizes bundle guides and leaves machine-readable files unchanged',()=>{
  const layers=[{name:'layer-1.gif',data:new Uint8Array([1,2,3]),x:90}];
  TintLang.set('zh');
  const zh=bundleFiles(),zhWez=TintWez.files(theme,layers);
  assert.match(zh['README.txt'].toString(),/应用到软件/);
  assert.match(zhWez['README.txt'],/独立目录/);
  TintLang.set('en');
  const en=bundleFiles(),enWez=TintWez.files(theme,layers);
  assert.match(en['README.txt'].toString(),/Use theme/);
  assert.match(enWez['README.txt'],/wezterm --config-file/);
  assert.doesNotMatch(en['README.txt'].toString()+enWez['README.txt'],/\p{Script=Han}/u);
  assert.throws(()=>TintWez.files(theme,layers,{viewportAspect:-1}),/positive/);
  for(const [enFiles,zhFiles] of [[en,zh],[enWez,zhWez]]){
    assert.deepEqual(Object.keys(enFiles),Object.keys(zhFiles));
    for(const key of Object.keys(zhFiles))if(key!=='README.txt')assert.deepEqual(enFiles[key],zhFiles[key]);
  }
});

test('installation instructions, mapping reports and screenshots follow the current language',t=>{
  const node=()=>({
    dataset:{},children:[],textContent:'',setAttribute(){},showModal(){this.open=true;},
    append(child){this.children.push(child);},replaceChildren(){this.children=[];}
  });
  const nodes=new Map();
  const querySelector=s=>{if(!nodes.has(s))nodes.set(s,node());return nodes.get(s);};
  const proof=['vscode','pi'].map(key=>({...node(),dataset:{proof:key}}));
  globalThis.document={querySelector,querySelectorAll:()=>proof,createElement:node};
  t.after(()=>{delete globalThis.document;TintLang.set('zh');});
  const current=()=>({target:'pi',state:{theme},shown:true,motion:true});
  const guide=TintInstall.mount({deliver:()=>({file:{filename:'test'},mapped:['ask.background'],skipped:['slider.radius']}),
    current,defaultOutput:()=>'pi',help:TintLang.tips});
  TintLang.set('en');
  for(const format of Object.keys(TintFormats.labels).filter(k=>!['palette','card','css'].includes(k))){
    guide.open(format);
    for(const choice of querySelector('#applyChoices').children){
      choice.onclick();
      assert.ok(querySelector('#steps').children.length>=2,format);
      for(const el of [...nodes.values(),choice,...querySelector('#steps').children]){
        assert.doesNotMatch(el.textContent,/\p{Script=Han}/u,format);
      }
    }
  }
  for(const b of proof){b.onclick();assert.doesNotMatch(querySelector('#proofText').textContent,/\p{Script=Han}/u);}
  TintLang.set('zh');
  guide.open('pi');
  assert.match(querySelector('#applyReport summary').textContent,/已映射 1 项，未映射 1 项/);
  assert.match(querySelector('#steps').children[0].textContent,/保留文件名/);
  proof[0].onclick();
  assert.match(querySelector('#proofText').textContent,/已安装/);
});
