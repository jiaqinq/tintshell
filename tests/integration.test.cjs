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
require('../editor-exports.js');
require('../cn-agents.js');
require('../opencode.js');
require('../terminal-hosts.js');
require('../more-agents.js');
require('../card.js');
require('../formats.js');
const cli=(args,input='')=>execFileSync(process.execPath,[path.resolve(__dirname,'../cli.cjs'),...args],{encoding:'utf8',input,windowsHide:true,maxBuffer:8*1024*1024});
test('six palettes produce all target formats, with no private wall data',()=>{
  assert.equal(Object.keys(TintFormats.labels).length,23);
  assert.deepEqual(Object.values(TintFormats.groups).flat().sort(),Object.keys(TintFormats.labels).sort());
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
test('direct, editor and terminal profiles resolve to the documented outputs',()=>{
  const agents=JSON.parse(cli(['agents'])).profiles;
  assert.equal(Object.keys(agents).length,38);
  for(const [key,profile] of Object.entries(agents)) {
    assert.ok(Object.hasOwn(TintFormats.labels,profile.format));
    assert.deepEqual(TintFormats.build(key,presets[0]),TintFormats.build(profile.format,presets[0]));
  }
  const input=serialize(presets[1]);
  assert.equal(cli(['export','copilot-cli','--host','kitty'],input),cli(['export','kitty'],input));
  assert.equal(cli(['export','cursor'],input),cli(['export','vscode-settings'],input));
  assert.equal(agents.copilot.kind,'editor');
  assert.equal(agents['copilot-cli'].kind,'terminal');
});
test('editor colors and Aider fragments are data-only and retain syntax settings',()=>{
  const t={...presets[1],name:'枝 <芽> & "木"'};
  const parse=key=>JSON.parse(TintFormats.build(key,t).content);
  assert.equal(parse('vscode-settings')['workbench.colorCustomizations']['editor.background'],t.bg);
  assert.equal(parse('vscode-settings')['editor.tokenColorCustomizations'].textMateRules.length,6);
  const zed=parse('zed').themes[0];
  assert.equal(zed.appearance,'light');
  assert.equal(zed.style['terminal.ansi.bright_magenta'].length,7);
  assert.equal(zed.style.syntax.function.color,t.accent);
  const idea=TintFormats.build('junie',t).content;
  assert.ok(idea.includes('枝 &lt;芽&gt; &amp; &quot;木&quot;'));
  assert.ok(idea.includes('parent_scheme="Default"'));
  const aider=TintFormats.build('aider',t).content.trim().split('\n');
  assert.equal(aider.length,9);
  assert.ok(aider.every(line=>/^[a-z-]+-color: "#[a-f0-9]{6}"$/i.test(line)));
});
test('site contains only the designer, gallery, approved JSON and reviewed captures',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tintshell-site-'));
  const assets=readCommunity().filter(i=>i.sceneFile).map(i=>i.sceneFile);
  assets.push(...new Set(Object.values(TintVerified).flatMap(r=>r.baseline?[r,r.baseline]:[r]).filter(r=>r.file?.startsWith('docs/proofs/')).map(r=>'verified-'+r.hash+'.png')));
  t.after(()=>{
    for(const file of ['index.html','gallery.html','catalog.json','theme.schema.json','robots.txt','sitemap.xml','preview.png','private.txt',...assets])fs.rmSync(path.join(dir,file),{force:true});
    fs.rmdirSync(dir);
  });
  const result=site(dir);
  assert.deepEqual(fs.readdirSync(dir).sort(),['catalog.json','gallery.html','index.html','preview.png','robots.txt','sitemap.xml','theme.schema.json',...assets].sort());
  const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
  assert.equal(html,render());
  assert.doesNotMatch(html,/<script\b[^>]*\bsrc=|<link\b[^>]*\bstylesheet/);
  assert.match(html,/<link rel="canonical" href="https:\/\/jiaqinq\.github\.io\/tintshell\/">/);
  assert.match(html,/<meta property="og:image" content="https:\/\/jiaqinq\.github\.io\/tintshell\/preview\.png">/);
  assert.match(html,/<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml;base64,/);
  const galleryHtml=fs.readFileSync(path.join(dir,'gallery.html'),'utf8');
  assert.match(galleryHtml,/<link rel="canonical" href="https:\/\/jiaqinq\.github\.io\/tintshell\/gallery\.html">/);
  assert.match(galleryHtml,/<meta property="og:title" id="ogTitle"/);
  assert.match(galleryHtml,/<meta name="description" id="metaDescription"/);
  assert.match(fs.readFileSync(path.join(dir,'robots.txt'),'utf8'),/Sitemap: https:\/\/jiaqinq\.github\.io\/tintshell\/sitemap\.xml/);
  const sitemap=fs.readFileSync(path.join(dir,'sitemap.xml'),'utf8');
  assert.match(sitemap,/<loc>https:\/\/jiaqinq\.github\.io\/tintshell\/<\/loc>/);
  assert.match(sitemap,/<loc>https:\/\/jiaqinq\.github\.io\/tintshell\/gallery\.html<\/loc>/);
  assert.ok(fs.readFileSync(path.join(dir,'preview.png')).equals(fs.readFileSync(path.join(__dirname,'..','docs','preview.png'))));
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
