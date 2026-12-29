'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
require('../formats.js');
const audit=require('../audit.js');
const script=require.resolve('../audit.js');
const document=path.resolve(__dirname,'../UI-AUDIT.md');

test('every designer profile and both alternate layouts have bilingual reference notes',()=>{
  const expected=[...Object.keys(TintFormats.profiles),'dsh','chatgpt'];
  assert.deepEqual(Object.keys(audit).sort(),expected.sort());
  assert.equal(new Set(Object.values(audit).map(([zh])=>zh)).size,expected.length);
  for(const [id,entry] of Object.entries(audit)){
    assert.equal(entry.length,3,id);
    const [zh,en,url]=entry;
    assert.match(zh,/\p{Script=Han}/u,id);
    assert.match(zh,/未/,id);
    assert.match(en,/unverified|no .* was tested/i,id);
    assert.doesNotMatch(en,/\p{Script=Han}/u,id);
    assert.doesNotMatch(zh+en,/[\r\n|<>]/,id);
    const link=new URL(url);
    assert.equal(link.protocol,'https:',id);
    assert.ok(link.hostname.includes('.')&&!link.username&&!link.password,id);
  }
});

test('the browser registry initializes offline without a document, modules or network',()=>{
  const context=vm.createContext({});
  vm.runInContext(fs.readFileSync(script,'utf8'),context);
  assert.deepEqual(JSON.parse(JSON.stringify(context.TintAudit)),audit);
  assert.ok(Object.isFrozen(context.TintAudit));
});

test('the published matrix matches every current profile, translation and source',()=>{
  const env=process.platform==='win32'?{SystemRoot:process.env.SystemRoot}:{};
  const generated=execFileSync(process.execPath,[script],{encoding:'utf8',env,windowsHide:true});
  assert.equal(fs.readFileSync(document,'utf8').replace(/\r\n/g,'\n'),generated,'Run node audit.js --write');
  for(const [id,[zh,en,url]] of Object.entries(audit)){
    const row=generated.split('\n').find(line=>line.includes('(`'+id+'`)'));
    assert.ok(row&&row.includes(zh)&&row.includes(en)&&row.includes(']('+url+')'),id);
  }
});
