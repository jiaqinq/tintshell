'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const color = require('../color.js');
const { presets, art, keys, normalize, cleanName, convert, serialize, inspect } = require('../palette.js');
require('../exports.js');
const { build } = globalThis.SkinExports;
const expected = {
  dusk: ['暮色山岚', 'dark'], ink: ['水墨江南', 'light'], ocean: ['深海蓝鲸', 'dark'],
  grove: ['抹茶山谷', 'light'], dune: ['敦煌流金', 'dark'], city: ['霓虹山城', 'dark']
};
const base = presets[0];
const file = theme => JSON.stringify({ format: 'tintshell-v1', theme });

test('six distinct presets use eight color roles and matching local artwork', () => {
  assert.deepEqual(keys, ['bg', 'surface', 'text', 'muted', 'accent', 'syntax', 'success', 'danger']);
  assert.deepEqual(presets.map(p => p.id).sort(), Object.keys(expected).sort());
  assert.equal(new Set(presets.map(p => p.accent)).size, 6);
  for (const theme of presets) {
    assert.equal(theme.name, expected[theme.id][0]);
    assert.equal(art[theme.id], 'art/' + theme.id + '.svg');
    const svg = readFileSync(join(__dirname, '..', art[theme.id]), 'utf8');
    assert.match(svg, /<svg\b[^>]*\bviewBox="/);
    for (const key of keys) assert.match(theme[key], /^#[A-F0-9]{6}$/);
  }
});

for (const preset of presets) {
  test(preset.id + ' survives import, passes contrast checks and exports to three formats', () => {
    const saved = serialize(preset);
    assert.deepEqual(JSON.parse(saved), { format: 'tintshell-v1', theme: preset });
    const restored = Object.freeze(convert(saved));
    assert.notEqual(restored, preset);
    assert.deepEqual(restored, preset);
    assert.equal(serialize(restored), saved);
    const { rows, failed } = inspect(restored);
    assert.equal(failed, 0);
    assert.deepEqual(rows.map(row => row.key), keys.slice(2));
    for (const row of rows) {
      const ratios = [preset.bg, preset.surface].map(bg => color.contrast(bg, preset[row.key]));
      assert.equal(row.threshold, row.key === 'muted' ? 3 : 4.5);
      assert.equal(row.ratio, Math.min(...ratios));
      assert.ok(row.ok && row.ratio >= row.threshold, row.key);
    }
    const variant = expected[preset.id][1];
    const desktop = build('codex', restored).content;
    assert.match(desktop, /^codex-theme-v1:/);
    const parsed = JSON.parse(desktop.slice('codex-theme-v1:'.length));
    assert.equal(parsed.variant, variant);
    assert.equal(parsed.theme.surface, preset.bg);
    assert.equal(parsed.theme.accent, preset.accent);
    const claude = JSON.parse(build('claude', restored).content);
    assert.equal(claude.base, variant);
    assert.equal(claude.name, preset.name);
    assert.equal(claude.overrides.userMessageBackground, preset.surface);
    const terminal = build('terminal', restored).content;
    for (const key of ['name', ...keys]) {
      assert.ok(terminal.includes('<string>' + preset[key] + '</string>'), key);
    }
  });
}

test('report catches individual layer failures and uses the unrounded ratio before repair', () => {
  const source = Object.freeze({ ...base, bg: '#FFFFFF', surface: '#EEEEEE', text: '#767676',
    muted: '#777777', accent: '#777777', success: '#000000', danger: '#000000', syntax: '#000000' });
  assert.ok(color.contrast(source.bg, source.text) >= 4.5);
  assert.ok(color.contrast(source.surface, source.text) < 4.5);
  const report = inspect(source);
  assert.equal(report.failed, 2);
  assert.deepEqual(report.rows.filter(r => !r.ok).map(r => r.key), ['text', 'accent']);
  const swapped = { ...source, bg: source.surface, surface: source.bg };
  assert.deepEqual(inspect(swapped), report);
  const borderline = inspect({ ...source, surface: source.bg });
  assert.equal(borderline.failed, 1); // #777777 on white rounds to 4.5 at one decimal.
  assert.equal(inspect(convert(serialize(color.repair(source)))).failed, 0);
});

test('custom palettes canonicalize colors, strip unrelated fields and isolate preview opacity', () => {
  const raw = Object.freeze({ ...base, name: '  海 🌊  ', accent: '#abc123', id: '../x',
    opacity: 40, wallpaper: 'local-only', config: { preview: true } });
  const clean = convert(serialize(raw));
  assert.deepEqual(clean, { ...base, name: '海 🌊', accent: '#ABC123', id: 'custom', opacity: 40 });
  for (const target of ['codex', 'claude', 'terminal']) {
    assert.deepEqual(build(target, clean), build(target, { ...clean, opacity: 100 }));
  }
  for (const opacity of [40, 70, 100]) assert.equal(normalize({ ...raw, opacity }).opacity, opacity);
  for (const opacity of [39, 101, '64', null, undefined, 42.5]) {
    assert.equal(normalize({ ...raw, opacity }).opacity, 98);
  }
  for (const id of [undefined, null, 3, ['ink'], { toString: null }, 'constructor', '__proto__']) {
    assert.equal(convert(file({ ...base, id })).id, 'custom');
  }
});

test('names strip control characters and remain stable at the Unicode length limit', () => {
  assert.equal(cleanName('\u202E秋\n山\u2069\ud800'), '秋 山');
  assert.equal(cleanName('🌊'.repeat(30)), '🌊'.repeat(28));
  const saved = serialize({ ...base, name: '虹'.repeat(27) + ' 夜' });
  assert.equal(convert(saved).name, '虹'.repeat(27));
  assert.equal(serialize(convert(saved)), saved);
  for (const name of ['', '   ', '\n\0\u202E', null, 123, ['海']]) {
    assert.throws(() => convert(file({ ...base, name })), TypeError);
  }
});

test('malformed JSON, unrelated formats, missing themes and invalid color fields are rejected', () => {
  assert.throws(() => convert('{"format":'), SyntaxError);
  for (const input of ['null', '{}', '[]', file(null), file({}), JSON.stringify(base),
    JSON.stringify({ format: 'tintshell-v2', theme: base }), build('claude', base).content]) {
    assert.throws(() => convert(input), TypeError);
  }
  for (const key of keys) {
    for (const value of [null, undefined, 0, '#FFF', '#abcdef88', '#zzzzzz', ['#123456'], '#112233\n']) {
      const invalid = { ...base, [key]: value };
      assert.throws(() => convert(file(invalid)), TypeError);
      assert.throws(() => serialize(invalid), TypeError);
    }
  }
});
