'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const test=require('node:test');
const {prepareScene}=require('../scene.cjs');
require('../formats.js');
require('../destinations.js');
require('../verified.js');
function cli(args,doc,status=0){
  const r=spawnSync(process.execPath,[path.resolve(__dirname,'../cli.cjs'),'--lang','en',...args],{
    input:doc?JSON.stringify(doc):'',encoding:'utf8',maxBuffer:16*1024*1024,windowsHide:true,
    env:process.platform==='win32'?{SystemRoot:process.env.SystemRoot}:{}
  });
  assert.equal(r.status,status,r.stderr);
  return status===0?JSON.parse(r.stdout):JSON.parse(r.stderr);
}
function unpack(result){
  const bytes=Buffer.from(result.content,result.encoding),files={};
  for(let off=0;bytes.readUInt32LE(off)===0x04034b50;){
    const size=bytes.readUInt32LE(off+18),n=bytes.readUInt16LE(off+26),name=bytes.toString('utf8',off+30,off+30+n);
    assert.ok(!name.includes('..')&&!name.startsWith('/')&&!Object.hasOwn(files,name),name);
    off+=30+n+bytes.readUInt16LE(off+28);
    files[name]=bytes.subarray(off,off+size);off+=size;
  }
  return files;
}
test('each profile has bilingual observed evidence with a matching image digest and a hosted run',()=>{
  const catalog=cli(['agents']);
  assert.equal(Object.keys(catalog.layouts).length,40);
  for(const [key,{observed:r}] of Object.entries(catalog.layouts)){
    assert.match(r.zh,/\p{Script=Han}/u,key);assert.doesNotMatch(r.en,/\p{Script=Han}/u,key);
    assert.ok(r.en.length>10&&Number.isSafeInteger(r.run)&&r.version,key);
    assert.match(r.file,/^docs\/(proofs\/[a-z0-9-]+|dsh-before)\.png$/);
    const bytes=fs.readFileSync(path.resolve(__dirname,'..',r.file));
    assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
    assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex').slice(0,12),r.hash,key);
  }
});
test('all destinations form one readable archive with scoped native themes and shared plugins',()=>{
  const ids=Object.keys(cli(['agents']).destinations);
  assert.equal(ids.length,45);
  const result=cli(['make','selected',...ids],cli(['scene','orbit-walk']));
  const files=unpack(result),index=JSON.parse(files['index.json']);
  assert.deepEqual(Object.keys(index.targets),ids);
  assert.ok(!files['shared/TintShell.scene.json']);
  for(const [id,r] of Object.entries(index.targets)){
    assert.ok(r.paths.length&&r.paths.every(name=>files[name].length>0),id);
    assert.equal(r.format,TintDestinations.route(id).format);
  }
  assert.deepEqual(index.targets.chatgpt.paths,index.targets['claude-web'].paths);
  assert.notEqual(index.targets.dsh.paths[0],index.targets.chatgpt.paths[0]);
  assert.ok(index.targets.cursor.paths.some(n=>n.endsWith('.vsix')));
  assert.ok(index.targets.codex.paths.every(n=>n.startsWith('codex/')));
});
test('saved destinations round-trip, CLI selection overrides them, ordinary colors omit private assets',()=>{
  const doc=cli(['scene','orbit-walk']);
  doc.destinations=['codex','zed'];
  doc.pet={name:'Private pet',color:'#ff1100',image:null,sheet:false,scale:70,flip:true};
  doc.parts.modelPanel={background:'#abcd98'};
  const first=unpack(cli(['make','selected'],doc));
  assert.deepEqual(Object.keys(JSON.parse(first['index.json']).targets),doc.destinations);
  for(const file of Object.values(first)){
    assert.ok(!file.includes('Private pet')&&!file.includes('data:image/')&&!file.includes('data:video/'));
  }
  const second=unpack(cli(['make','selected','cursor','--scene'],doc));
  const copy=JSON.parse(second['shared/TintShell.scene.json']);
  assert.deepEqual(copy.destinations,['cursor']);assert.deepEqual(copy.pet,doc.pet);
  assert.deepEqual(copy.parts.modelPanel,doc.parts.modelPanel);
  prepareScene('demo',copy);
  for(const destinations of [[],['codex','codex'],['constructor'],['../zed'],['cursor',0]]){
    assert.throws(()=>prepareScene('demo',{...doc,destinations}));
  }
  for(const pet of [{sheet:true},{scale:101},{flip:1},{image:'https://example.invalid/pet.png'},{name:'\u202ebad'}]){
    assert.throws(()=>prepareScene('demo',{...doc,pet:{...doc.pet,...pet}}));
  }
  cli(['make','selected','codex','../zed'],doc,2);
});
