'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
const {execFileSync}=require('node:child_process');
const {site}=require('../site.cjs');
const {render}=require('../build.cjs');
const {readCommunity}=require('../community.cjs');
const {presets,serialize,convert}=require('../palette.js');
require('../color.js');
require('../exports.js');
require('../host-exports.js');
require('../card.js');
require('../formats.js');
const cli=(args,input='')=>execFileSync(process.execPath,[path.resolve(__dirname,'../cli.cjs'),...args],{encoding:'utf8',input,windowsHide:true});
test('six palettes produce ten target formats, with no private wall data',()=>{
  assert.equal(Object.keys(TintFormats.labels).length,10);
  for(const t of presets) {
    for(const format of Object.keys(TintFormats.labels)) {
      const {filename,mime,content}=TintFormats.build(format,{...t,wall:'private-photo'});
      assert.ok(filename&&mime&&content);
      assert.doesNotMatch(content,/private-photo|data:image|file:\/\//);
      if(format==='gemini'){
        const doc=JSON.parse(content);
        assert.equal(doc.type,'custom');assert.equal(doc.text.primary,t.text);
        assert.equal(doc.status.error,t.danger);assert.equal(doc.background.primary,t.bg);
      }
      if(format==='pi'){
        const doc=JSON.parse(content);
        assert.match(doc.name,/^tintshell-[a-z0-9-]+$/);
        assert.equal(filename,doc.name+'.json');
        assert.equal(Object.keys(doc.colors).length,51);
        assert.equal(doc.colors.syntaxKeyword,t.accent);
        assert.equal(doc.colors.toolDiffAdded,t.success);
        assert.equal(doc.colors.toolDiffRemoved,t.danger);
        assert.equal(doc.export.pageBg,t.bg);
      }
    }
  }
});
test('site contains only index and two public JSON resources',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tintshell-site-'));
  t.after(()=>{
    for(const file of ['index.html','catalog.json','theme.schema.json','private.txt'])fs.rmSync(path.join(dir,file),{force:true});
    fs.rmdirSync(dir);
  });
  const result=site(dir);
  assert.deepEqual(fs.readdirSync(dir).sort(),['catalog.json','index.html','theme.schema.json']);
  const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
  assert.equal(html,render());
  assert.doesNotMatch(html,/<script\b[^>]*\bsrc=|<link\b[^>]*\bstylesheet/);
  const raw=html.match(/data-community="([^"]+)"/)[1];
  assert.deepEqual(JSON.parse(Buffer.from(raw,'base64').toString()),readCommunity());
  assert.deepEqual(result,JSON.parse(fs.readFileSync(path.join(dir,'catalog.json'),'utf8')));
  fs.writeFileSync(path.join(dir,'private.txt'),'not for deployment');
  assert.throws(()=>site(dir),/Unexpected file/);
});
test('a preloaded offline preview does not interpret markup in names',()=>{
  const name='</script><img src=x>🌊';
  const html=cli(['preview'],serialize({...presets[0],name}));
  assert.equal(html.includes(name),false);
  const encoded=html.match(/data-tint="([^"]+)"/)[1];
  assert.equal(convert(Buffer.from(encoded,'base64').toString()).name,name);
});
test('CLI can discover, edit and submit a valid remix locally',()=>{
  const list=JSON.parse(cli(['gallery'])).themes;
  const original=list.find(t=>t.slug==='tidal-night');
  const theme=cli(['pick',original.slug]);
  const updated=cli(['edit','--name','新月','--accent','#8899aa'],theme);
  const draft=JSON.parse(cli(['draft','--author','Tide','--remix-of',original.slug],updated));
  assert.equal(draft.theme.name,'新月');
  assert.equal(draft.theme.accent,'#8899AA');
  assert.equal(draft.remixOf,original.slug);
  assert.equal(draft.author,'Tide');
  assert.equal(draft.format,'tintshell-v1');
});
test('CLI matches browser outputs',()=>{
  const doc=serialize(presets[2]);
  for (const target of Object.keys(TintFormats.labels)) {
    const expected=TintFormats.build(target,presets[2]).content;
    assert.equal(cli(['export',target],doc).trimEnd(),expected.trimEnd());
  }
});
