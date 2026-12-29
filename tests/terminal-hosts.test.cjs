'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const test = require('node:test');
const { runInNewContext } = require('node:vm');
const { presets, keys } = require('../palette.js');
const host = require('../host-exports.js');
const api = require('../terminal-hosts.js');

const extensions = {
  ghostty: '.ghostty', kitty: '.kitty.conf',
  alacritty: '.alacritty.toml', iterm2: '.itermcolors'
};
const targets = Object.keys(extensions);
const ansi = [
  'black', 'red', 'green', 'yellow', 'blue', 'purple', 'cyan', 'white',
  'brightBlack', 'brightRed', 'brightGreen', 'brightYellow',
  'brightBlue', 'brightPurple', 'brightCyan', 'brightWhite'
];

test('classic scripts and CommonJS return identical standalone text without a client', () => {
  const context = {};
  for (const file of ['host-exports.js', 'terminal-hosts.js']) {
    runInNewContext(readFileSync(require.resolve('../' + file), 'utf8'), context);
  }
  assert.deepEqual(Object.keys(context), ['HostExports', 'TerminalExports']);
  assert.equal(globalThis.TerminalExports, api);
  const theme = Object.freeze({ ...presets[0], id: 'tintshell-dusk-c2aaff' });
  for (const target of targets) {
    const exported = api.build(target, theme);
    assert.deepEqual({ ...context.TerminalExports.build(target, theme) }, exported);
    assert.deepEqual(Object.keys(exported).sort(), ['content', 'filename', 'mime']);
    assert.equal(exported.filename, theme.id + extensions[target]);
    assert.ok(exported.content.endsWith('\n'));
    assert.match(exported.mime, target === 'iterm2' ? /^application\/xml/ :
      target === 'alacritty' ? /^application\/toml/ : /^text\/plain/);
  }
});

// Parse the constrained TOML we emit. Only color tables and quoted hex colors
// are allowed; reject duplicate settings, accidental directives, and extra data.
function parseAlacritty(text) {
  const result = {};
  let section;
  for (const line of text.trim().split('\n')) {
    if (!line) continue;
    const header = /^\[colors\.([a-z]+)\]$/.exec(line);
    if (header) {
      assert.ok(!Object.hasOwn(result, header[1]));
      section = result[header[1]] = {};
      continue;
    }
    const field = /^([a-z]+) = "(#[0-9a-f]{6})"$/i.exec(line);
    assert.ok(section && field, line);
    assert.ok(!Object.hasOwn(section, field[1]));
    section[field[1]] = field[2];
  }
  return result;
}

// Read the fixed single-preset plist structure and round-trip the sRGB values.
function parseIterm(text) {
  const lines = text.trim().split('\n').map(line => line.trim());
  assert.equal(lines.shift(), '<?xml version="1.0" encoding="UTF-8"?>');
  assert.equal(lines.shift(), '<plist version="1.0">');
  assert.equal(lines.shift(), '<dict>');
  assert.equal(lines.pop(), '</plist>');
  assert.equal(lines.pop(), '</dict>');
  const entries = {};
  while (lines.length) {
    const [, role] = /^<key>([A-Za-z0-9 ]+)<\/key>$/.exec(lines.shift());
    assert.ok(!Object.hasOwn(entries, role));
    assert.equal(lines.shift(), '<dict>');
    assert.equal(lines.shift(), '<key>Color Space</key><string>sRGB</string>');
    assert.equal(lines.shift(), '<key>Alpha Component</key><real>1</real>');
    const rgb = ['Red', 'Green', 'Blue'].map(channel => {
      const [, key, value] = /^<key>(\w+) Component<\/key><real>([\d.]+)<\/real>$/.exec(lines.shift());
      assert.equal(key, channel);
      assert.ok(Number(value) >= 0 && Number(value) <= 1);
      return Math.round(Number(value) * 255).toString(16).padStart(2, '0');
    });
    assert.equal(lines.shift(), '</dict>');
    entries[role] = '#' + rgb.join('').toUpperCase();
  }
  return entries;
}

for (const theme of presets) {
  const scheme = JSON.parse(host.build('windows-terminal', theme).content);
  const palette = ansi.map(slot => scheme[slot]);
  const { background, foreground, cursorColor, selectionBackground } = scheme;

  test(theme.id + ' Ghostty and kitty match all 16 indexed colors and color options', () => {
    const ghostty = api.build('ghostty', theme).content.trim().split('\n');
    assert.deepEqual(ghostty.sort(), [
      'background = ' + background, 'foreground = ' + foreground,
      'cursor-color = ' + cursorColor, 'cursor-text = ' + background,
      'selection-background = ' + selectionBackground, 'selection-foreground = ' + foreground,
      ...palette.map((value, slot) => 'palette = ' + slot + '=' + value)
    ].sort());
    const kitty = api.build('kitty', theme).content.trim().split('\n');
    assert.deepEqual(kitty.sort(), [
      'background ' + background, 'foreground ' + foreground,
      'cursor ' + cursorColor, 'cursor_text_color ' + background,
      'selection_background ' + selectionBackground, 'selection_foreground ' + foreground,
      ...palette.map((value, slot) => 'color' + slot + ' ' + value)
    ].sort());
  });

  test(theme.id + ' Alacritty includes both ANSI groups with TOML magenta keys', () => {
    const names = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
    const table = offset => Object.fromEntries(names.map((name, i) => [name, palette[i + offset]]));
    assert.deepEqual(parseAlacritty(api.build('alacritty', theme).content), {
      primary: { background, foreground },
      cursor: { text: background, cursor: cursorColor },
      selection: { text: foreground, background: selectionBackground },
      normal: table(0), bright: table(8)
    });
  });

  test(theme.id + ' iTerm2 round-trips every 8-bit color channel in the preset', () => {
    assert.deepEqual(parseIterm(api.build('iterm2', theme).content), {
      'Background Color': background, 'Foreground Color': foreground,
      'Cursor Color': cursorColor, 'Cursor Text Color': background,
      'Bold Color': foreground, 'Link Color': cursorColor,
      'Selected Text Color': foreground, 'Selection Color': selectionBackground,
      ...Object.fromEntries(palette.map((value, slot) => ['Ansi ' + slot + ' Color', value]))
    });
  });
}

test('only validated colors enter the config and no name becomes an instruction', () => {
  const theme = { ...presets[0], name: '🌙\ninclude example.conf\n</dict>', opacity: 40,
    wallpaper: 'private.png', extra: 'unused', id: '../a / b' };
  for (const target of targets) {
    const exported = api.build(target, theme);
    assert.equal(exported.content, api.build(target, presets[0]).content);
    assert.equal(exported.filename, 'a-b' + extensions[target]);
    for (const key of keys) {
      assert.throws(() => api.build(target, { ...theme, [key]: '#aabbcc\nother' }), TypeError);
    }
  }
  assert.throws(() => api.build('constructor', theme), RangeError);
  assert.throws(() => api.build('unknown', theme), RangeError);
});
