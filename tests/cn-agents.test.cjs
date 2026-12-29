'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInContext, createContext } = require('node:vm');
const api = require('../cn-agents.js');
const { presets, keys } = require('../palette.js');
const { contrast } = require('../color.js');
const { build } = api;
const hex = /^#[0-9a-f]{6}$/i;
const kimiTokens = [
  'primary', 'accent', 'text', 'textStrong', 'textDim', 'textMuted', 'border', 'borderFocus',
  'success', 'warning', 'error', 'diffAdded', 'diffRemoved', 'diffAddedStrong',
  'diffRemovedStrong', 'diffGutter', 'diffMeta', 'roleUser', 'shellMode'
];
const qwenColors = [
  'Background', 'Foreground', 'LightBlue', 'AccentBlue', 'AccentPurple', 'AccentCyan',
  'AccentGreen', 'AccentYellow', 'AccentRed', 'Comment', 'Gray', 'DiffAdded', 'DiffRemoved',
  'DiffModified'
];

test('classic scripts and Node produce identical theme documents without client access', () => {
  const page = createContext({});
  for (const file of ['../color.js', '../cn-agents.js']) {
    runInContext(readFileSync(require.resolve(file), 'utf8'), page);
  }
  assert.equal(globalThis.CnExports, api);
  assert.deepEqual(Object.keys(page.CnExports), ['build']);
  for (const target of ['kimi', 'qwen']) {
    const saved = build(target, presets[0]);
    assert.deepEqual(Object.keys(saved).sort(), ['content', 'filename', 'mime']);
    assert.equal(saved.mime, 'application/json;charset=utf-8');
    const preview = Object.freeze({ ...presets[0], opacity: 40, wall: 'private', settings: { extra: 1 } });
    assert.deepEqual({ ...page.CnExports.build(target, preview) }, saved);
  }
});

for (const preset of presets) {
  const id = 'tintshell-' + preset.id + '-' + preset.accent.slice(1).toLowerCase();
  const t = Object.freeze({ ...preset, id });

  test(t.id + ' Kimi identifier matches filename and all 19 colors are valid', () => {
    const { filename, content } = build('kimi', t);
    const theme = JSON.parse(content);
    assert.deepEqual(Object.keys(theme).sort(), ['base', 'colors', 'displayName', 'name']);
    assert.equal(filename, id + '-kimi.json');
    assert.equal(theme.name + '.json', filename);
    assert.equal(theme.displayName, preset.name);
    assert.equal(theme.base, ['ink', 'grove'].includes(preset.id) ? 'light' : 'dark');
    const c = theme.colors;
    assert.deepEqual(Object.keys(c).sort(), [...kimiTokens].sort());
    for (const key of kimiTokens) assert.match(c[key], hex, key);
    assert.equal(c.primary, t.accent);
    assert.equal(c.accent, t.syntax);
    assert.equal(c.text, t.text);
    assert.equal(c.textMuted, t.muted);
    assert.equal(c.success, t.success);
    assert.equal(c.error, t.danger);
    assert.equal(c.diffAdded, t.success);
    assert.equal(c.diffRemoved, t.danger);
    for (const key of ['text', 'diffAdded', 'diffRemoved']) {
      assert.ok(contrast(c[key + 'Strong'], t.bg) >= contrast(c[key], t.bg));
    }
  });

  test(t.id + ' Qwen exports one flat custom theme with tinted diff backgrounds', () => {
    const { filename, content } = build('qwen', t);
    assert.equal(filename, id + '-qwen.json');
    const doc = JSON.parse(content);
    assert.deepEqual(Object.keys(doc).sort(), ['name', 'type', 'GradientColors', ...qwenColors].sort());
    assert.equal(doc.name, t.name);
    assert.equal(doc.type, 'custom');
    for (const key of qwenColors) assert.match(doc[key], hex, key);
    assert.deepEqual(doc.GradientColors, [t.accent, t.syntax, t.success]);
    assert.equal(doc.Background, t.bg);
    assert.equal(doc.Foreground, t.text);
    assert.equal(doc.AccentBlue, t.accent);
    assert.equal(doc.AccentPurple, t.syntax);
    assert.equal(doc.AccentGreen, t.success);
    assert.equal(doc.AccentRed, t.danger);
    assert.equal(doc.Comment, t.muted);
    for (const [bg, color] of [[doc.DiffAdded, t.success], [doc.DiffRemoved, t.danger],
      [doc.DiffModified, t.accent]]) {
      assert.notEqual(bg, t.bg);
      assert.notEqual(bg, color);
      assert.ok(contrast(bg, t.text) >= 4.5);
    }
  });
}

test('filenames and display names handle unusual characters and the Qwen length limit', () => {
  const t = { ...presets[0], id: '..\\..\\CON', name: ' 月 "光" 🌊\r\n\u202e' };
  for (const target of ['kimi', 'qwen']) {
    const file = build(target, t);
    assert.match(file.filename, /^[a-z0-9-]+-(?:kimi|qwen)\.json$/);
    const doc = JSON.parse(file.content);
    assert.equal(doc.displayName || doc.name, '月 "光" 🌊');
  }
  const name = '海' + '🌊'.repeat(27);
  assert.equal(JSON.parse(build('qwen', { ...t, name }).content).name, '海' + '🌊'.repeat(24));
  assert.equal(JSON.parse(build('qwen', { ...t, name: '\0' }).content).name, 'con-qwen');
});

test('unsupported formats, malformed palettes and non-hex colors fail before export', () => {
  assert.throws(() => build('__proto__', presets[0]), RangeError);
  for (const target of ['kimi', 'qwen']) {
    assert.throws(() => build(target, null), TypeError);
    for (const key of keys) {
      for (const bad of [undefined, null, ['#123456'], '#ABC', '#11223344', 'red', '#123456\n']) {
        assert.throws(() => build(target, { ...presets[0], [key]: bad }), TypeError);
      }
    }
  }
});
