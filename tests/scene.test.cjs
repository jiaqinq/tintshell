'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {tmpdir} = require('node:os');
const {join} = require('node:path');
const {createHash} = require('node:crypto');
const test = require('node:test');
const palette = require('../palette.js');
const {sceneAsset} = require('../scene.cjs');
const {readCommunity} = require('../community.cjs');
require('../stickers.js');

const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const gif = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
const embedded = (type, data) => 'data:' + type + ';base64,' + Buffer.from(data).toString('base64');
const sticker = (changes = {}) => ({
  kind:'text', value:'<moon> 星星🌙', poster:null, x:77.4, y:15.5, angle:-15,
  size:8, opacity:92, behind:false, fx:'float', ink:'#De2145', ...changes
});
const work = (changes = {}) => ({
  format:'tintshell-scene-v1', theme:palette.presets[0], wall:gif, wallPoster:png, origin:'',
  stickers:[sticker(), sticker({kind:'image', value:png, size:120, flipX:true, flipY:true})],
  parts:{slider:{fill:'#123456', thumbSize:18}, 'codex:chat:0.1':{weight:400, background:'#7C8193'}},
  bindings:{'codex:chat:0.1':'ask'}, effort:2, policy:0, target:'codex', scene:'chat', shown:true, motion:true,
  ...changes
});
const submission = (changes = {}) => ({
  author:'Example', remixOf:null, format:'tintshell-community-scene-v1', project:work(), ...changes
});
const simple = remixOf => ({author:'ABC', remixOf, format:'tintshell-v1', theme:palette.presets[1]});

// Files exist only in new temporary directories. Never inspect any client settings.
function folders(t) {
  const root = fs.mkdtempSync(join(tmpdir(), 'tintshell-scenes-'));
  const themes = join(root,'community'), scenes = join(root,'scenes'), files = new Set();
  fs.mkdirSync(themes);
  fs.mkdirSync(scenes);
  t.after(() => {
    for (const file of files) fs.unlinkSync(file);
    fs.rmdirSync(themes);
    fs.rmdirSync(scenes);
    fs.rmdirSync(root);
  });
  function put(name, data, dir = scenes) {
    const file = join(dir, name + '.json');
    fs.writeFileSync(file, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data));
    files.add(file);
    return file;
  }
  return {put, themes, read:() => readCommunity(themes, scenes)};
}

test('public projects round-trip to the editor, with stable bytes and canonical origin', () => {
  const doc = work();
  const asset = sceneAsset('front', doc);
  const parsed = JSON.parse(asset.content);
  assert.equal(asset.sha256, createHash('sha256').update(asset.content).digest('hex'));
  assert.equal(asset.filename, 'front--' + asset.sha256.slice(0,16) + '.scene.json');
  assert.deepEqual(parsed, {...doc, origin:'front'});
  assert.deepEqual(TintStickers.normalize(parsed.stickers), parsed.stickers);
  assert.equal(doc.origin, '');
  const parts = {'codex:chat:0.1':{background:'#7C8193',weight:400}, slider:doc.parts.slider};
  assert.deepEqual(sceneAsset('front', work({parts, origin:'earlier'})), asset);
  assert.notEqual(sceneAsset('front', work({motion:false})).filename, asset.filename);
  const old = work({wall:null});
  delete old.bindings;
  delete old.wallPoster;
  const legacy = JSON.parse(sceneAsset('legacy', old).content);
  assert.deepEqual(legacy.bindings, {});
  assert.equal(legacy.wallPoster, null);
});

test('only public metadata goes in the catalogue and the scene file stays reproducible', t => {
  const {put, read, themes} = folders(t);
  put('wave', submission());
  assert.deepEqual(readCommunity(themes), []);
  const [item] = read();
  assert.equal(item.project.origin, 'wave');
  assert.equal(item.project.wallPoster, png);
  assert.equal(item.sceneFile, sceneAsset(item.slug, item.project).filename);
  assert.deepEqual(JSON.parse(JSON.stringify(item)), {
    slug:'wave', author:'Example', remixOf:null, theme:palette.presets[0], sceneFile:item.sceneFile,
    sceneSummary:{target:'codex', scene:'chat', motion:true, stickers:2, parts:2, animatedWall:true}
  });
  assert.doesNotMatch(JSON.stringify({...item}), /moon|data:image|wallPoster/);
});

test('palette and scene sources share one namespace, including forward links and cycles', t => {
  const {put, read, themes} = folders(t);
  put('scene', submission({remixOf:'start'}));
  assert.throws(read, /来源不存在/);
  put('start', simple(null), themes);
  put('again', simple('scene'), themes);
  assert.deepEqual(read().map(x => x.slug), ['again','scene','start']);
  put('start', simple('again'), themes);
  assert.throws(read, /循环/);
  put('scene', simple(null), themes);
  assert.throws(read, /标识重复/);
});

test('scene envelope validates file size, UTF-8 and nested duplicate fields before normalizing', t => {
  const {put, read} = folders(t);
  for (const changes of [{author:'../me'}, {format:'tintshell-v1'}, {remixOf:'../../x'}, {project:null}, {extra:1}]) {
    put('sample',submission(changes));
    assert.throws(read, /sample\.json/);
  }
  put('sample', JSON.stringify(submission()).replace('"fx":', '"f\\u0078":"none","fx":'));
  assert.throws(read, /重复字段/);
  put('sample', Buffer.from([0xff, 0xed]));
  assert.throws(read, /UTF-8/);
  const file = put('sample', submission());
  fs.truncateSync(file, 40 * 1024 * 1024 + 1);
  assert.throws(read, /40 MiB/);
});

test('scene validation rejects unsafe paths, external resources and unsupported component styles', () => {
  for (const slug of ['../bad', 'con', 'bad.json', 'a\\b', 'a--b']) {
    assert.throws(() => sceneAsset(slug, work()));
  }
  for (const patch of [
    {format:'invalid'}, {target:'constructor'}, {target:'x'}, {scene:'../home'}, {policy:3}, {effort:0.5},
    {origin:'../a'}, {motion:0}, {shown:1}, {extra:true}, {theme:{...palette.presets[0], wall:png}},
    {theme:{...palette.presets[0], name:'<script>x</script>'}}, {parts:{frame:{url:'https://example.invalid'}}},
    {parts:{frame:{background:'url(example)'}}}, {parts:{'unknown:chat:1':{weight:500}}},
    {bindings:{'codex:chat:0.1':'constructor'}}, {bindings:{'codex:chat:0.2':'ask'}},
    {bindings:{slider:'ask'}}, {bindings:null}, {parts:null}, {stickers:Array(33).fill(sticker())}
  ]) assert.throws(() => sceneAsset('safe', work(patch)));
  for (const change of [
    {value:'https://example.invalid/'}, {value:'javascript:alert(1)'}, {value:'<script>alert(1)</script>'},
    {x:-1}, {y:101}, {size:201}, {opacity:0}, {flipX:1}, {flipY:false}, {extra:true},
    {poster:png}, {fx:'url(...)'}, {ink:'red'}, {kind:'iframe'}, {behind:'true'}
  ]) assert.throws(() => sceneAsset('safe', work({stickers:[sticker(change)]})));
});

test('raster data must agree with its type, size, framing and static-poster rules', () => {
  const huge = Buffer.from(png.split(',')[1], 'base64');
  huge.writeUInt32BE(32000001, 16);
  const corrupt = Buffer.from(png.split(',')[1], 'base64');
  corrupt[45] ^= 1;
  for (const wall of [
    'https://example.invalid/p.png', '../wall.jpg', 'data:image/png;base64,AAAA',
    embedded('image/svg+xml','<svg/>'), embedded('image/png','<script>bad()</script>'),
    embedded('image/png',huge), embedded('image/png',corrupt), png + '!', png.replace('image/png','image/gif'),
    gif.slice(0,-4), embedded('image/webp','RIFF0000WEBP'), embedded('image/jpeg','bad jpeg bytes')
  ]) assert.throws(() => sceneAsset('safe', work({wall})));
  assert.throws(() => sceneAsset('safe', work({wall:null, wallPoster:png})));
  assert.throws(() => sceneAsset('safe', work({wallPoster:gif})));
  assert.throws(() => sceneAsset('safe', work({stickers:[sticker({kind:'image',value:'data:text/html;base64,QQ=='})]})));
});

test('embedded video elements need a supported container header and a still poster', () => {
  // Synthetic container headers exercise validation only. No codec or player is invoked.
  const mp4 = embedded('video/mp4',Buffer.from('000000146674797069736f6d0000000069736f6d','hex'));
  const webm = embedded('video/webm',Buffer.from('1a45dfa3874282847765626d','hex'));
  const video = sticker({kind:'video',value:mp4,poster:png,cover:true,flipX:true,behind:true,size:200});
  const make = patch => sceneAsset('safe',work({stickers:[{...video,...patch}]}));
  for (const value of [mp4, webm]) {
    const parsed = JSON.parse(make({value}).content);
    assert.deepEqual(TintStickers.normalize(parsed.stickers), [{...video,value}]);
  }
  for (const changes of [
    {poster:null}, {poster:gif}, {poster:'file:///cover.png'}, {value:png},
    {value:'https://example.invalid/movie.mp4'}, {value:mp4.replace('mp4','webm')},
    {value:embedded('video/mp4','no container header')}, {value:embedded('video/webm','not an EBML file')}
  ]) assert.throws(() => make(changes));
});
