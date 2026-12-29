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
  const [html,raw,schema]=await Promise.all(['','catalog.json','theme.schema.json'].map(read));
  const catalog=JSON.parse(raw);
  for (const [name,actual] of [['catalog.json',catalog],['theme.schema.json',JSON.parse(schema)]]) {
    const expected=JSON.parse(fs.readFileSync(path.join(__dirname,'public',name),'utf8'));
    assert.deepEqual(actual,expected,name+' differs from this revision');
  }
  assert.ok(html.includes('<title>TintShell')&&html.includes('id="allAgents"'));
  const match=html.match(/data-community="([A-Za-z0-9+/=]+)"/);
  assert.ok(match,'missing embedded gallery');
  assert.deepEqual(JSON.parse(Buffer.from(match[1],'base64').toString('utf8')),catalog.community);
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
