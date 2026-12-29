'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
require('../color.js');
const { presets, roles } = require('../palette.js');
const api = require('../card.js');
const { build } = api;

test('card exports the same API under Node and as a standalone classic script', () => {
  assert.equal(api, globalThis.TintCard);
  const browser = vm.createContext({});
  for (const file of ['../color.js', '../card.js']) {
    vm.runInContext(readFileSync(require.resolve(file), 'utf8'), browser);
  }
  assert.equal(browser.TintCard.build(presets[0]).content, build(presets[0]).content);
});

test('six presets produce deterministic 1080 × 1350 cards with eight accurate labels and colors', () => {
  for (const preset of presets) {
    const input = Object.freeze({ ...preset });
    const card = build(input);
    assert.deepEqual(card, build(input));
    assert.equal(card.filename, input.id + '.card.svg');
    assert.equal(card.mime, 'image/svg+xml;charset=utf-8');
    const { content } = card;
    assert.match(content, /^<svg [^>]*width="1080" height="1350" viewBox="0 0 1080 1350"/);
    assert.match(content, /<\/svg>\s*$/);
    assert.ok(content.includes(input.name + ' · TintShell 彩壳'));
    assert.ok(content.includes(['ink', 'grove'].includes(input.id) ? '浅色主题' : '深色主题'));
    assert.match(content, /palette\.ts/);
    assert.match(content, /<linearGradient/);
    for (const [key, label] of Object.entries(roles)) {
      const swatch = content.split('<g transform="translate(').find(part => part.includes('>' + label + '</text>'));
      assert.ok(swatch, label);
      assert.ok(swatch.includes('fill="' + input[key] + '"'));
      assert.ok(swatch.includes('>' + input[key] + '</text>'));
    }
  }
});

test('cards use only local SVG paint references and never consult image or configuration fields', () => {
  const input = {
    ...presets[0], id: 'custom',
    get wallpaper() { throw new Error('unexpected artwork read'); },
    get config() { throw new Error('unexpected configuration read'); },
    get opacity() { throw new Error('unexpected preview read'); },
  };
  const { content, filename } = build(input);
  assert.equal(filename, 'custom.card.svg');
  assert.doesNotMatch(content, /<(?:image|foreignObject|script|style|a)\b|href=|@import|data:|blob:/i);
  const ids = new Set(Array.from(content.matchAll(/\bid="([^"]+)"/g), match => match[1]));
  for (const [, ref] of content.matchAll(/url\(([^)]+)\)/g)) {
    assert.ok(ref.startsWith('#') && ids.has(ref.slice(1)), ref);
  }
});

test('user text is escaped as XML, with controls removed and filenames restricted to known IDs', () => {
  const name = '海🌊 <&>"\'\u0000夜\ud800月\uffff';
  const { content, filename } = build({ ...presets[0], name, id: '../out.svg' });
  assert.equal(filename, 'custom.card.svg');
  assert.ok(content.includes('海🌊 &lt;&amp;&gt;&quot;&apos; 夜 月'));
  assert.doesNotMatch(content, /[\u0000\ud800-\udfff\uffff]/u);
  const nested = build({ ...presets[0], name: '</title><image href="x"/>' });
  assert.doesNotMatch(nested.content, /<image\b/);
  assert.match(nested.content, /&lt;\/title&gt;&lt;image/);
  for (const name of [null, ' ', '\u202E', 88]) {
    assert.throws(() => build({ ...presets[0], name }), TypeError);
  }
});

test('long titles remain intact in the accessible title and fit within two bounded lines', () => {
  for (const name of ['山'.repeat(28), '🌊'.repeat(28), 'W'.repeat(28)]) {
    const { content } = build({ ...presets[0], name });
    assert.ok(content.includes('<title id="title">' + name));
    const lines = [...content.matchAll(/<text x="62" [^>]*textLength="(\d+)"[^>]*>([^<]+)<\/text>/g)];
    assert.equal(lines.length, 2);
    assert.equal(lines.map(line => line[2]).join(''), name);
    assert.ok(lines.every(line => Number(line[1]) <= 656));
  }
});

test('malformed paint values are rejected before being used as attributes', () => {
  for (const key of Object.keys(roles)) {
    for (const value of ['#abc', '#00000000', '#FFFFFF" x="1', 'url(#x)', ['#abcdef'], null]) {
      assert.throws(() => build({ ...presets[0], [key]: value }), TypeError);
    }
  }
});

test('an unfinished monochrome palette keeps its exact swatches and contrasting captions', () => {
  const palette = { ...presets[0], ...Object.fromEntries(Object.keys(roles).map(key => [key, '#000000'])) };
  const { content } = build(palette);
  assert.match(content, /^<svg [^>]*fill="#FFFFFF">/);
  assert.equal((content.match(/>#000000<\/text>/g) || []).length, 8);
});
