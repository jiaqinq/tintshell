'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const test = require('node:test');
const {assetFor, renderGallery} = require('../gallery.cjs');
const {readCommunity} = require('../community.cjs');
const palette = require('../palette.js');

const entries = readCommunity();
const night = entries.find(item => item.slug === 'tidal-night');
const sunrise = entries.find(item => item.slug === 'tidal-sunrise');

function dataFrom(html) {
  const tags = [...html.matchAll(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/gi)];
  assert.equal(tags.length, 1);
  return JSON.parse(tags[0][1]);
}

test('gallery downloads are importable palettes with filenames tied to the published bytes', () => {
  for (const item of entries.filter(item=>!item.sceneFile)) {
    const {filename, content, sha256} = assetFor(item);
    assert.deepEqual(JSON.parse(content), {format:'tintshell-v1', theme:item.theme});
    assert.deepEqual(palette.convert(content), item.theme);
    assert.equal(sha256, createHash('sha256').update(content, 'utf8').digest('hex'));
    assert.equal(filename, item.slug + '--' + sha256.slice(0,16) + '.tint.json');
  }
});

test('changing attribution keeps the same attachment, changing colors creates another revision', () => {
  const current = assetFor(night);
  assert.deepEqual(assetFor({...night, author:'Another creator'}), current);
  const next = assetFor({...night, theme:{...night.theme, accent:'#ABCDEF'}});
  assert.notEqual(next.filename, current.filename);
  assert.notEqual(next.sha256, current.sha256);
  assert.equal(palette.convert(next.content).accent, '#ABCDEF');
});

test('gallery embeds every approved work, its source and a shared copy of each illustration', () => {
  const {items, artwork, snapshot} = dataFrom(renderGallery(entries));
  assert.equal(snapshot, null);
  assert.equal(items.length, entries.length);
  for (const item of entries) {
    const rendered = items.find(work => work.slug === item.slug);
    assert.equal(rendered.author, item.author);
    assert.equal(rendered.remixOf, item.remixOf);
    assert.equal(rendered.filename, assetFor(item).filename);
    assert.deepEqual(rendered.theme, item.theme);
  }
  const ids = new Set(entries.map(item => item.theme.id).filter(id => Object.hasOwn(palette.art,id)));
  assert.deepEqual(new Set(Object.keys(artwork).filter(k=>!k.startsWith('cover-'))), ids);
  for (const key of ids) assert.match(artwork[key], /^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+=*$/);
  for(const item of entries.filter(i=>i.sceneFile)){
    const file=assetFor(item);
    assert.equal(file.filename,item.sceneFile);
    assert.deepEqual(JSON.parse(file.content),item.project);
    assert.ok(!JSON.stringify(items).includes('data:image/'));
  }
  assert.equal(items.find(item => item.slug === night.slug).dark, true);
  assert.equal(items.find(item => item.slug === sunrise.slug).dark, false);
});

test('contributed names remain inert even when they resemble closing tags or template markers', () => {
  const name = '</script><b>$&<!--data-->';
  const work = {...night, slug:'special', author:'Example', theme:{...night.theme, name, id:'custom'}};
  const snapshot = {special:{count:0, available:true}};
  const html = renderGallery([work], snapshot);
  assert.ok(!html.includes(name));
  const embedded = dataFrom(html);
  assert.equal(embedded.items[0].theme.name, name);
  assert.equal(embedded.items[0].sample, false);
  assert.deepEqual(embedded.artwork, {});
  assert.deepEqual(embedded.snapshot, snapshot);
});

test('empty galleries embed an empty collection without invented totals', () => {
  assert.deepEqual(dataFrom(renderGallery([])), {items:[], artwork:{}, snapshot:null});
});

test('publishing skips identical bytes, detects accidental changes and never overwrites a release attachment', () => {
  const {plan} = require('../tools/gallery-assets.cjs');
  const file = assetFor(night);
  const asset = {name:file.filename, state:'uploaded', size:Buffer.byteLength(file.content), digest:'sha256:'+file.sha256};
  assert.deepEqual(plan([night], []), [file]);
  assert.deepEqual(plan([night,sunrise], [asset]), [assetFor(sunrise)]);
  assert.throws(()=>plan([night],[{...asset,digest:'sha256:bad'}]), /Verify/);
  assert.throws(()=>plan([night],[{...asset,state:'starter'}]), /Verify/);
  assert.throws(()=>plan([night],[{...asset,size:0}]), /Verify/);
});

test('all first-party examples meet contrast targets and stay localized', () => {
  const examples=entries.filter(item=>TintLang.isSample(item));
  assert.equal(examples.length,8);
  const lang=TintLang.code;
  try{
    TintLang.set('en');
    for(const {theme} of examples){
      assert.equal(palette.inspect(theme).failed,0,theme.name);
      assert.doesNotMatch(TintLang.ui(theme.name),/\p{Script=Han}/u);
    }
  }finally{TintLang.set(lang);}
});
