'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {mkdtempSync,readdirSync,rmdirSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join,resolve}=require('node:path');
const palette=require('../palette.js');
const gif=require('../motion-gif.js');
const cli=resolve(__dirname,'../cli.cjs');
const theme=palette.presets[0];
const basic={format:'tintshell-v1',theme};
const pixels=gif.encode(1,1,[new Uint8ClampedArray([40,60,80,255]),new Uint8ClampedArray([90,120,160,255])]);
const wall='data:image/gif;base64,'+Buffer.from(pixels).toString('base64');
const scene={format:'tintshell-scene-v1',theme,wall,origin:'',parts:{input:{background:'#122334'}},
  target:'codex',scene:'chat',shown:true,motion:true,effort:2,policy:0,
  stickers:[{kind:'text',value:'Made here',x:30,y:40,angle:15,opacity:80,size:8,behind:false,fx:'swing',ink:'#ffee33'}]};

function run(args,input='',expected=0){
  const dir=mkdtempSync(join(tmpdir(),'tintshell-pack-'));
  try{
    const env={HOME:dir,USERPROFILE:dir,APPDATA:dir,LOCALAPPDATA:dir,TMPDIR:dir,TMP:dir,TEMP:dir};
    if(process.platform==='win32')env.SystemRoot=process.env.SystemRoot;
    const out=spawnSync(process.execPath,[cli,...args],{
      env,cwd:dir,encoding:'utf8',input:typeof input==='string'?input:JSON.stringify(input),
      windowsHide:true,timeout:15000,maxBuffer:5*1024*1024
    });
    assert.ifError(out.error);
    assert.equal(out.status,expected,args.join(' ')+'\n'+out.stderr);
    assert.deepEqual(readdirSync(dir),[]);
    if(expected!==0){
      assert.equal(out.stdout,'');
      return JSON.parse(out.stderr).error;
    }
    assert.equal(out.stderr,'');
    return JSON.parse(out.stdout);
  }finally{rmdirSync(dir);}
}

function files(format,input){
  const f=run(['--lang','en','make',format],input);
  assert.equal(f.format,format);
  assert.equal(f.encoding,'base64');
  assert.equal(f.mime,format==='live-vsix'?'application/vsix':'application/zip');
  assert.match(f.filename,/^[\w-]+\.(?:zip|vsix)$/);
  const data=Buffer.from(f.content,'base64'),output={};
  assert.equal(data.readUInt32LE(0),0x04034b50);
  for(let at=0;data.readUInt32LE(at)===0x04034b50;){
    const length=data.readUInt32LE(at+18),size=data.readUInt16LE(at+26);
    const file=data.toString('utf8',at+30,at+30+size);
    at+=30+size+data.readUInt16LE(at+28);
    output[file]=data.subarray(at,at+length);
    at+=length;
  }
  return output;
}

test('make help is bilingual and package names do not change the 23 existing export formats',()=>{
  const targets=Object.keys(run(['agents']).targets);
  assert.equal(targets.length,23);
  for(const language of ['en','zh']){
    const help=run(['--lang',language,'--help']).commands.make;
    for(const id of ['web-skin','live-vsix','dsh']){
      assert.ok(help.includes(id));assert.ok(!targets.includes(id));
    }
    assert.equal(/\p{Script=Han}/u.test(help),language==='zh');
  }
});

test('make live-vsix inlines preset art and keeps validated scene layers separate from the program',()=>{
  const plain=files('live-vsix',basic),full=files('live-vsix',scene);
  const appearance=JSON.parse(full['extension/appearance.json']);
  assert.match(JSON.parse(plain['extension/appearance.json']).wall,/^data:image\/svg\+xml;base64,/);
  assert.equal(appearance.wall,wall);
  assert.deepEqual(appearance.parts,scene.parts);
  assert.equal(appearance.stickers[0].value,'Made here');
  assert.deepEqual(plain['extension/extension.js'],full['extension/extension.js']);
  assert.equal(JSON.parse(full['extension/package.json']).main,'./extension.js');
});

test('make web-skin packages artwork and GIF bytes without reading a user path',()=>{
  const plain=files('web-skin',basic),full=files('web-skin',scene);
  assert.ok(Object.keys(plain).some(k=>/^media\/\d+\.svg$/.test(k)));
  const layers=JSON.parse(full['layers.json']).layers;
  assert.deepEqual(full[layers[0].value],Buffer.from(pixels));
  assert.equal(layers[1].value,'Made here');
  assert.deepEqual(plain['worker.js'],full['worker.js']);
});

test('make dsh packages both a palette and a full theme',()=>{
  for(const doc of [basic,scene]){
    const result=files('dsh',doc);
    assert.ok(Object.keys(result).length>1);
    assert.ok(Object.keys(result).some(k=>/\.js$/.test(k)));
  }
});

test('dynamic packages reject invalid scene media, external paths, unexpected settings and file arguments',()=>{
  for(const id of ['web-skin','live-vsix','dsh']){
    const err=run(['--lang','en','make',id],{...scene,wall:'https://example.org/private.png'},2);
    assert.match(err,/Invalid project/);assert.doesNotMatch(err,/private|example.org/);
    assert.match(run(['--lang','zh','make',id],{...scene,wall:'data:image/png;base64,SGVsbG8='},2),/作品无效/);
    run(['make',id,'--in','test.json'],scene,2);
  }
  run(['make','live-vsix'],{...scene,arbitrary:'hidden'},2);
  run(['make','web-skin'],{...basic,theme:{...theme,id:'../file'}},2);
  run(['make','web-skin'],{...scene,parts:{input:{background:'url(test)'}}},2);
});
