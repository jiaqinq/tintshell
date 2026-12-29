'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { runInNewContext } = require('node:vm');
const { readFileSync } = require('node:fs');
const { presets, keys } = require('../palette.js');
const api = require('../more-agents.js');
const { build } = api;

// Check precisely the two-level, quoted-scalar YAML subset the exporter emits.
// A second document, unchecked fields or duplicate keys must fail this check.
function readSkin({ content, filename, mime }) {
  assert.equal(mime, 'application/yaml;charset=utf-8');
  assert.match(filename, /^[a-z0-9-]+-hermes\.yaml$/);
  const [name, description, header, ...entries] = content.split('\n');
  assert.match(name, /^name: "[a-z0-9-]+"$/);
  assert.equal(JSON.parse(name.slice('name: '.length)) + '.yaml', filename);
  assert.match(description, /^description: ".*"$/u);
  assert.equal(header, 'colors:');
  assert.equal(entries.pop(), '');
  const colors = {};
  for (const line of entries) {
    const match = /^  ([a-z_]+): "(#[0-9a-fA-F]{6})"$/.exec(line);
    assert.ok(match, line);
    assert.ok(!Object.hasOwn(colors, match[1]), match[1]);
    colors[match[1]] = match[2];
  }
  return { description: JSON.parse(description.slice('description: '.length)), colors };
}

test('browser script and CommonJS export the same Hermes skin without client access', () => {
  const page = {};
  runInNewContext(readFileSync(require.resolve('../more-agents.js'), 'utf8'), page);
  assert.equal(globalThis.MoreExports, api);
  assert.deepEqual(Object.keys(page), ['MoreExports']);
  const t = Object.freeze({ ...presets[0], opacity: 42, wall: 'private', customCSS: 'unused' });
  const saved = build('hermes', presets[0]);
  assert.deepEqual(Object.keys(saved).sort(), ['content', 'filename', 'mime']);
  assert.deepEqual({ ...page.MoreExports.build('hermes', t) }, saved);
});

for (const t of presets) {
  test(t.id + ' maps all eight palette roles to Hermes template and CLI color keys', () => {
    const id = 'tintshell-' + t.id + '-' + t.accent.slice(1).toLowerCase();
    const file = build('hermes', { ...t, id });
    const { description, colors } = readSkin(file);
    assert.equal(file.filename, id + '-hermes.yaml');
    assert.equal(description, t.name);
    assert.deepEqual(colors, {
      background: t.bg, ui_accent: t.accent, banner_accent: t.accent,
      banner_title: t.syntax, banner_text: t.text, ui_text: t.text,
      banner_dim: t.muted, banner_border: t.muted, ui_border: t.muted,
      ui_ok: t.success, ui_warn: t.syntax, ui_error: t.danger,
      prompt: t.text, input_rule: t.accent, response_border: t.syntax,
      status_bar_bg: t.surface, status_bar_text: t.text, status_bar_good: t.success,
      status_bar_warn: t.syntax, status_bar_critical: t.danger, status_bar_bad: t.danger,
      status_bar_strong: t.accent, status_bar_dim: t.muted,
      session_label: t.accent, session_border: t.muted, ui_label: t.syntax,
      completion_menu_bg: t.bg, completion_menu_current_bg: t.surface,
      completion_menu_meta_bg: t.bg, completion_menu_meta_current_bg: t.surface,
      selection_bg: t.surface, voice_status_bg: t.surface, shell_dollar: t.syntax
    });
  });
}

test('names stay within one YAML scalar even with quotes, line breaks and YAML markers', () => {
  const name = '海 # "蓝" 🌊 \\ \n---\u0085customCSS: |\u2028 &anchor\u202e';
  for (const id of ['../temp', 'C:\\a\\b', '.', 'NUL', '星', null, 'x'.repeat(200)]) {
    const file = build('hermes', { ...presets[1], name, id });
    assert.ok(file.filename.length < 64);
    assert.equal(readSkin(file).description, '海 # "蓝" 🌊 \\  --- customCSS: |  &anchor');
  }
});

test('unsupported export types and malformed colors fail without generating a skin', () => {
  for (const target of ['copilot-cli', 'constructor', undefined]) {
    assert.throws(() => build(target, presets[0]), RangeError);
  }
  assert.throws(() => build('hermes', null), TypeError);
  for (const key of keys) {
    for (const bad of [null, undefined, ['#123456'], '#123', '#abcdef44', '#123456\n', 'red']) {
      assert.throws(() => build('hermes', { ...presets[0], [key]: bad }), TypeError);
    }
  }
});
