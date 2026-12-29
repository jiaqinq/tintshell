'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const test = require('node:test');
require('../color.js');
const palette = require('../palette.js');
const { readCommunity } = require('../community.cjs');

function submission(remixOf = null) {
  return {
    author: '青山 Art_7.0-X', remixOf, format: 'tintshell-v1',
    theme: { ...palette.presets[0], name: '远山 🌙', accent: '#abCDef' }
  };
}

function scratch(t) {
  const dir = fs.mkdtempSync(join(tmpdir(), 'tintshell-community-'));
  t.after(() => {
    for (const entry of fs.readdirSync(dir)) {
      const file = join(dir, entry);
      if (fs.lstatSync(file).isDirectory()) fs.rmdirSync(file);
      else fs.unlinkSync(file);
    }
    fs.rmdirSync(dir);
  });
  const write = (filename, data) => fs.writeFileSync(join(dir, filename),
    typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data));
  return { dir, write, read: () => readCommunity(dir) };
}

test('the two shipped TintShell examples form a remix pair and meet contrast targets', () => {
  const items = readCommunity();
  const original = items.find(item => item.slug === 'tidal-night');
  const remix = items.find(item => item.slug === 'tidal-sunrise');
  assert.equal(original.remixOf, null);
  assert.equal(remix.remixOf, original.slug);
  assert.notEqual(original.theme.name, remix.theme.name);
  assert.notEqual(original.theme.accent, remix.theme.accent);
  for (const { author, theme } of [original, remix]) {
    assert.equal(author, 'TintShell');
    const base = palette.presets.find(p => p.id === theme.id);
    assert.ok(base);
    assert.notEqual(theme.name, base.name);
    assert.notEqual(theme.accent, base.accent);
    assert.equal(palette.inspect(theme).failed, 0);
    assert.deepEqual(palette.convert(palette.serialize(theme)), theme);
  }
});

test('sorted slugs may refer forward and share a source, with no metadata inside theme', t => {
  const { dir, write, read } = scratch(t);
  assert.deepEqual(read(), []);
  write('z-9.json', '\uFEFF' + JSON.stringify(submission()));
  write('b.json', submission('z-9'));
  write('a.json', submission('b'));
  write('c.json', submission('b'));
  const items = read();
  assert.deepEqual(items.map(x => x.slug), ['a', 'b', 'c', 'z-9']);
  assert.deepEqual(items[0], {
    slug: 'a', author: '青山 Art_7.0-X', remixOf: 'b',
    theme: { ...submission().theme, accent: '#ABCDEF' }
  });
  assert.deepEqual(read(), items);
  assert.equal(JSON.parse(fs.readFileSync(join(dir, 'a.json'), 'utf8')).theme.accent, '#abCDef');
});

test('unknown sources, self-remixes and longer cycles fail', t => {
  const { write, read } = scratch(t);
  write('a.json', submission('missing'));
  assert.throws(read, /来源不存在/);
  write('a.json', submission('a'));
  assert.throws(read, /循环/);
  write('a.json', submission('b'));
  write('b.json', submission('c'));
  write('c.json', submission('b'));
  assert.throws(read, /循环/);
  for (const source of ['a.json', '../a', 'A', '', false, ['a'], {}]) {
    write('a.json', submission(source));
    assert.throws(read, /remixOf/);
  }
});

test('only the author display-name character set and length are accepted', t => {
  const { write, read } = scratch(t);
  for (const author of [null, 12, {}, [], ' ', '', '..', ' A', 'A ', 'a/b', '张三@站点',
    'x\n', 'X\u202E', '<b>X</b>', '☁️', '名'.repeat(33)]) {
    write('demo.json', { ...submission(), author });
    assert.throws(read, /author/);
  }
  write('demo.json', { ...submission(), author: '名'.repeat(32) });
  assert.equal(read()[0].author.length, 32);
});

test('rejects extra, missing, duplicate or mistyped fields before normalization', t => {
  const { write, read } = scratch(t);
  const good = submission();
  const invalid = [null, [], {}, { ...good, format: 'v2' }, { ...good, theme: null },
    { ...good, author: undefined }, { ...good, remixOf: undefined },
    { ...good, extra: true }, { ...good, ['__proto__']: {} }];
  for (const doc of invalid) {
    write('doc.json', doc);
    assert.throws(read, /doc\.json/);
  }
  for (const field of Object.keys(good.theme)) {
    write('doc.json', { ...good, theme: { ...good.theme, [field]: undefined } });
    assert.throws(read, /theme/);
  }
  const badValues = {
    name: ['', ' 天', '天 ', '太\u0001阳', '\ud800', '🌙'.repeat(29), 42],
    id: [null, 'arbitrary', '../ocean', ['ocean']],
    opacity: [39, 101, 50.5, '72', false],
    wallpaper: ['extra']
  };
  for (const role of palette.keys) badValues[role] = [null, ['#112233'], '#fff', '#112233\n', 'red'];
  for (const [key, values] of Object.entries(badValues)) {
    for (const value of values) {
      write('doc.json', { ...good, theme: { ...good.theme, [key]: value } });
      assert.throws(read, /doc\.json/, key);
    }
  }
  write('doc.json', '{"auth\\u006fr":"first",' + JSON.stringify(good).slice(1));
  assert.throws(read, /重复字段/);
  for (const opacity of [40, 100]) {
    const theme = { ...good.theme, opacity, id: 'custom', name: '🌙'.repeat(28) };
    write('doc.json', { ...good, theme });
    assert.equal(read()[0].theme.opacity, opacity);
  }
});

test('rejects invalid UTF-8, malformed JSON and files over 8 KiB', t => {
  const { write, read } = scratch(t);
  const doc = JSON.stringify(submission());
  const bytes = Buffer.from(doc);
  bytes[bytes.indexOf('远')] = 0xff;
  write('demo.json', bytes);
  assert.throws(read, /UTF-8/);
  for (const data of ['', '{', 'module.exports = {}']) {
    write('demo.json', data);
    assert.throws(read, /JSON/);
  }
  write('demo.json', doc + ' '.repeat(8192 - Buffer.byteLength(doc)));
  assert.equal(read().length, 1);
  write('demo.json', doc + ' '.repeat(8193 - Buffer.byteLength(doc)));
  assert.throws(read, /8 KiB/);
});

test('only flat ordinary files with canonical slug filenames are accepted', t => {
  const { dir, write, read } = scratch(t);
  for (const name of ['A.json', 'x.JSON', 'data.cjs', '.hidden', 'a.b.json', 'x--y.json',
    'x_.json', '-a.json', 'x-.json', 'x'.repeat(49) + '.json']) {
    write(name, submission());
    assert.throws(read, /文件名/);
    fs.unlinkSync(join(dir, name));
  }
  fs.mkdirSync(join(dir, 'nested.json'));
  assert.throws(read, /普通文件/);
});

test('refuses symlinks at the community root and inside it', t => {
  const { dir, read } = scratch(t);
  const target = scratch(t);
  const link = join(dir, 'entry.json');
  fs.symlinkSync(target.dir, link, process.platform === 'win32' ? 'junction' : 'dir');
  assert.throws(() => readCommunity(link), /符号链接/);
  assert.throws(read, /符号链接/);
  if (process.platform !== 'win32') {
    fs.unlinkSync(link);
    target.write('file.json', submission());
    fs.symlinkSync(join(target.dir, 'file.json'), link);
    assert.throws(read, /符号链接/);
  }
});
