// Verify the published static data with no authentication or write permissions.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {setTimeout:delay} = require('node:timers/promises');
const base='https://jiaqinq.github.io/tintshell/';
async function read(file){
  const url=new URL(file,base);
  url.searchParams.set('check',Date.now().toString());
  const response=await fetch(url,{signal:AbortSignal.timeout(20000),redirect:'error'});
  if(!response.ok)throw new Error(file+' HTTP '+response.status);
  return response.text();
}
async function check(){
  const [html,raw,schema,gallery,robots,sitemap]=await Promise.all(['','catalog.json','theme.schema.json','gallery.html','robots.txt','sitemap.xml'].map(read));
  const catalog=JSON.parse(raw);
  for (const [name,actual] of [['catalog.json',catalog],['theme.schema.json',JSON.parse(schema)]]) {
    const expected=JSON.parse(fs.readFileSync(path.join(__dirname,'public',name),'utf8'));
    assert.deepEqual(actual,expected,name+' differs from this revision');
  }
  assert.ok(html.includes('<title>TintShell')&&html.includes('id="allAgents"'));
  assert.match(html,/<link rel="canonical" href="https:\/\/jiaqinq\.github\.io\/tintshell\/">/);
  assert.match(robots,/Sitemap: https:\/\/jiaqinq\.github\.io\/tintshell\/sitemap\.xml/);
  assert.match(sitemap,/<loc>https:\/\/jiaqinq\.github\.io\/tintshell\/gallery\.html<\/loc>/);
  const preview=await fetch(new URL('preview.png',base),{signal:AbortSignal.timeout(20000),redirect:'error'});
  assert.ok(preview.ok,'preview.png HTTP '+preview.status);
  assert.match(preview.headers.get('content-type')||'',/image\/png/);
  assert.ok((await preview.arrayBuffer()).byteLength>10000,'preview.png is unexpectedly small');
  const match=html.match(/data-community="([A-Za-z0-9+/=]+)"/);
  assert.ok(match,'missing embedded gallery');
  assert.deepEqual(JSON.parse(Buffer.from(match[1],'base64').toString('utf8')),catalog.community);
  const embedded=gallery.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(embedded,'missing gallery data');
  const {items,snapshot}=JSON.parse(embedded[1]);
  assert.deepEqual(items.map(({filename,sample,dark,...item})=>item),catalog.community);
  assert.ok(Number.isSafeInteger(snapshot?.releaseId)&&snapshot.releaseId>0,'missing archive');
  for(const item of items){
    const record=snapshot.counts[item.slug];
    assert.ok(record.available&&Number.isSafeInteger(record.count)&&record.count>=0,item.slug+' download missing');
    if(item.sceneFile){
      assert.match(item.sceneFile,/^[a-z0-9-]+--[a-f0-9]{16}\.scene\.json$/);
      const expected=fs.readFileSync(path.join(__dirname,'public',item.sceneFile),'utf8');
      assert.ok(await read(item.sceneFile)===expected,item.slug+' project differs');
    }
  }
  console.log('Pages OK:',Object.keys(catalog.targets).length,'formats,',Object.keys(catalog.profiles).length,'profiles,',catalog.community.length,'community themes');
}
(async()=>{
  for(let attempt=1;attempt<=4;attempt++){
    try{await check();return;}
    catch(error){
      if(attempt===4)throw error;
      console.warn(error.message);
      await delay(15000);
    }
  }
})().catch(error=>{console.error(error.message);process.exitCode=1;});
