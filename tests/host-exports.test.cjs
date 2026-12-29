'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { keys, presets } = require('../palette.js');
const api = require('../host-exports.js');
const { build } = api;
const targets = ['vscode', 'windows-terminal', 'css'];
const ansi = ['black', 'blue', 'cyan', 'green', 'purple', 'red', 'white', 'yellow',
  'brightBlack', 'brightBlue', 'brightCyan', 'brightGreen', 'brightPurple', 'brightRed',
  'brightWhite', 'brightYellow'];

test('standalone script and CommonJS produce identical output with no client APIs', () => {
  const sandbox = {};
  runInNewContext(readFileSync(require.resolve('../host-exports.js'), 'utf8'), sandbox);
  assert.deepEqual(Object.keys(sandbox), ['HostExports']);
  assert.equal(globalThis.HostExports, api);
  assert.deepEqual(Object.keys(api), ['build']);
  for (const target of targets) {
    const original = build(target, presets[0]);
    assert.deepEqual(Object.keys(original).sort(), ['content', 'filename', 'mime']);
    const preview = { ...presets[0], opacity: 40, wallpaper: 'private', config: { mode: 1 } };
    assert.deepEqual({ ...sandbox.HostExports.build(target, Object.freeze(preview)) }, original);
  }
});

for (const preset of presets) {
  const id = 'tintshell-' + preset.id + '-' + preset.accent.slice(1).toLowerCase();
  const t = Object.freeze({ ...preset, id });

  test(preset.id + ' exports editor, chat, code and translucent diff theme colors', () => {
    const { content, filename, mime } = build('vscode', t);
    assert.equal(filename, id + '-color-theme.json');
    assert.match(mime, /^application\/json/);
    const theme = JSON.parse(content);
    assert.equal(theme.$schema, 'vscode://schemas/color-theme');
    assert.equal(theme.name, t.name);
    assert.equal(theme.type, ['ink', 'grove'].includes(preset.id) ? 'light' : 'dark');
    const c = theme.colors;
    assert.equal(c['editor.background'], t.bg);
    assert.equal(c['editor.foreground'], t.text);
    assert.equal(c['chat.requestBackground'], t.surface);
    assert.equal(c['chat.slashCommandForeground'], t.accent);
    for (const [op, value] of [['inserted', t.success], ['removed', t.danger]]) {
      const line = c['diffEditor.' + op + 'LineBackground'];
      const text = c['diffEditor.' + op + 'TextBackground'];
      assert.equal(line.slice(0, 7), value);
      assert.equal(text.slice(0, 7), value);
      const a = parseInt(line.slice(7), 16), b = parseInt(text.slice(7), 16);
      assert.ok(a > 0 && b > a && b < 255);
    }
    const scopes = { comment: t.muted, keyword: t.syntax, 'entity.name.function': t.accent,
      string: t.success, 'markup.inserted': t.success, 'markup.deleted': t.danger };
    for (const [scope, color] of Object.entries(scopes)) {
      const rule = theme.tokenColors.find(rule => rule.scope.includes(scope));
      assert.equal(rule.settings.foreground, color);
    }
  });

  test(preset.id + ' exports one Windows Terminal scheme matching editor ANSI slots', () => {
    const { content, filename, mime } = build('windows-terminal', t);
    assert.equal(filename, id + '.windows-terminal.json');
    assert.match(mime, /^application\/json/);
    const scheme = JSON.parse(content);
    assert.deepEqual(Object.keys(scheme).sort(),
      ['name', 'foreground', 'background', 'cursorColor', 'selectionBackground', ...ansi].sort());
    assert.equal(scheme.name, t.name);
    assert.equal(scheme.background, t.bg);
    assert.equal(scheme.foreground, t.text);
    assert.equal(scheme.cursorColor, t.accent);
    assert.equal(scheme.red, t.danger);
    assert.equal(scheme.green, t.success);
    assert.notEqual(scheme.selectionBackground, t.bg);
    for (const [key, value] of Object.entries(scheme)) {
      if (key !== 'name') assert.match(value, /^#[a-f\d]{6}$/i);
    }
    const { colors } = JSON.parse(build('vscode', t).content);
    for (const key of ansi) {
      const name = (key[0].toUpperCase() + key.slice(1)).replace('Purple', 'Magenta');
      assert.equal(colors['terminal.ansi' + name], scheme[key]);
    }
  });

  test(preset.id + ' CSS defines only the eight namespaced semantic variables', () => {
    const { content, filename, mime } = build('css', t);
    assert.equal(filename, id + '.css');
    assert.match(mime, /^text\/css/);
    const lines = content.trim().split('\n').map(line => line.trim());
    assert.equal(lines.shift(), ':root {');
    assert.equal(lines.pop(), '}');
    assert.deepEqual(lines.sort(), keys.map(key => '--tintshell-' + key + ': ' + t[key] + ';').sort());
  });
}

test('display names are data only and filenames are safe on Windows', () => {
  const name = '海 🌊 "}; body{color:red} /*';
  for (const id of ['../a/b', 'CON', 'Lpt1', '', 'A'.repeat(500)]) {
    const theme = { ...presets[0], id, name: name + '\r\n\u202E' };
    for (const target of targets) {
      const { content, filename } = build(target, theme);
      assert.match(filename, /^[a-z0-9-]+(?:\.windows-terminal)?\.(?:css|json)$/);
      assert.doesNotMatch(filename, /^(?:con|lpt1)\./i);
      assert.ok(filename.length < 100);
      if (target === 'css') assert.equal(content, build('css', presets[0]).content);
      else assert.equal(JSON.parse(content).name, name);
    }
  }
});

test('unknown targets and malformed colors are rejected before interpolation', () => {
  assert.throws(() => build('__proto__', presets[0]), RangeError);
  for (const target of targets) {
    assert.throws(() => build(target, null), TypeError);
    for (const key of keys) {
      for (const value of [undefined, null, ['#001122'], '#123', '#12345678', '#112233;}', '#112233\n']) {
        assert.throws(() => build(target, { ...presets[0], [key]: value }), TypeError);
      }
    }
  }
});
