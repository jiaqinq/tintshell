'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {total,read,badge}=require('../tools/deliveries.cjs');
const file=(name,count=1)=>({name,state:'uploaded',download_count:count});
test('delivery badge counts finished assets only and never equates service to people',()=>{
  assert.equal(total([file('TintShell.html',4),file('a.vsix',7),file('art.scene.json',2),
    file('theme.zip',3),file('SHA256SUMS.txt',45),{...file('draft.zip',10),state:'starter'}]),16);
  assert.throws(()=>total([file('test.zip',-2)]));
  assert.match(badge(1200),/1,200 次/);
  assert.match(badge(null),/暂不可用/);
  assert.match(badge(1200,'en'),/Release downloads 1,200"/);
  assert.match(badge(null,'en'),/Unavailable/);
  assert.doesNotMatch(badge(5,'en'),/users|visitors|\p{Script=Han}|<script|href=/iu);
  assert.doesNotMatch(badge(5),/用户|访客|<script|href=/);
});
test('all public release pages included, prereleases and drafts omitted',async()=>{
  const seen=[];
  const count=await read(async route=>{
    seen.push(route);
    if(route.startsWith('/releases/42/'))return [file('b.zip',2)];
    if(route.endsWith('page=1'))return [...Array(98).fill({assets:[file('item.json')]}),{draft:true},{prerelease:true}];
    return [{id:42,assets:Array(30).fill(file('b.zip'))}];
  });
  assert.equal(count,100);assert.equal(seen.length,3);
});
