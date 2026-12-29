const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

// No DOM, local storage, network, require, or Node globals in the script's realm.
const sandbox = {};
runInNewContext(readFileSync(join(__dirname, '..', 'exports.js'), 'utf8'), sandbox);
const { build } = sandbox.SkinExports;
const dark = Object.freeze({
  name: '薄雾 ✦ 月色 🌒', id: 'moon-fog',
  bg: '#10161b', surface: '#1E282F', text: '#f4f7fe', muted: '#a7b3c4',
  accent: '#88bcff', success: '#72dba5', danger: '#ff93ad', syntax: '#cba8ff'
});
const light = Object.freeze({
  name: '晴日', id: 'clear-day',
  bg: '#f7fbff', surface: '#e8f1f9', text: '#122234', muted: '#455467',
  accent: '#053486', success: '#075f36', danger: '#981342', syntax: '#6837ac'
});
const targets = ['codex', 'terminal', 'claude'];

test('classic script exports only the pure build function', () => {
  assert.deepEqual(Object.keys(sandbox), ['SkinExports']);
  assert.deepEqual(Object.keys(sandbox.SkinExports), ['build']);
  for (const target of targets) {
    const result = build(target, dark);
    assert.deepEqual(Object.keys(result).sort(), ['content', 'filename', 'mime']);
    assert.deepEqual(result, build(target, { ...dark, wallpaper: 'unused.jpg', unrelated: true }));
  }
});

for (const [theme, variant] of [[dark, 'dark'], [light, 'light']]) {
  test('Codex desktop ' + variant + ' is a single pasteable v1 string', () => {
    const { content, filename, mime } = build('codex', theme);
    assert.equal(filename, theme.id + '.codex.txt');
    assert.match(mime, /^text\/plain/);
    assert.match(content, /^codex-theme-v1:\{[^\r\n]+\}$/);
    assert.deepEqual(JSON.parse(content.slice('codex-theme-v1:'.length)), {
      codeThemeId: 'codex',
      variant,
      theme: {
        accent: theme.accent, ink: theme.text, surface: theme.bg,
        contrast: variant === 'dark' ? 60 : 45, opaqueWindows: true,
        fonts: { code: null, ui: null },
        semanticColors: { diffAdded: theme.success, diffRemoved: theme.danger, skill: theme.syntax }
      }
    });
  });

  test('Claude Code ' + variant + ' uses documented tokens and diff backgrounds', () => {
    const { content, filename, mime } = build('claude', theme);
    assert.equal(filename, theme.id + '.json');
    assert.match(mime, /^application\/json/);
    const parsed = JSON.parse(content);
    assert.deepEqual(Object.keys(parsed).sort(), ['base', 'name', 'overrides']);
    assert.equal(parsed.name, theme.name);
    assert.equal(parsed.base, variant);
    const o = parsed.overrides;
    assert.equal(o.claude, theme.accent);
    assert.equal(o.text, theme.text);
    assert.equal(o.inactive, theme.muted);
    assert.equal(o.userMessageBackground, theme.surface);
    assert.equal(o.error, theme.danger);
    assert.equal(o.success, theme.success);
    assert.equal(o.planMode, theme.syntax);
    assert.equal(o.background, undefined);
    assert.notEqual(o.diffAdded, theme.success);
    assert.notEqual(o.diffRemoved, theme.danger);
    assert.notEqual(o.diffAdded, o.diffAddedWord);
    assert.notEqual(o.diffRemoved, o.diffRemovedDimmed);
    for (const color of Object.values(o)) assert.match(color, /^#[\da-f]{6}$/i);
  });

  test('Codex CLI ' + variant + ' includes syntax, inline code and both diff backgrounds', () => {
    const { content, filename, mime } = build('terminal', theme);
    assert.equal(filename, 'custom-' + theme.id + '.tmTheme');
    assert.match(mime, /^application\/xml/);
    assert.match(content, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<plist version="1\.0">/);
    assert.ok(content.endsWith('</plist>\n'));
    assert.ok(content.includes('<string>' + theme.name + '</string>'));
    for (const role of ['bg', 'surface', 'text', 'muted', 'accent', 'success', 'danger', 'syntax']) {
      assert.ok(content.includes('<string>' + theme[role] + '</string>'), role);
    }
    assert.match(content, /<key>settings<\/key>\s*<array>\s*<dict>\s*<key>settings<\/key>/);
    assert.ok(content.includes('markup.inline.raw.string.markdown'));
    const overrides = JSON.parse(build('claude', theme).content).overrides;
    for (const [scope, color] of [['inserted', overrides.diffAdded], ['deleted', overrides.diffRemoved]]) {
      const section = content.split('<string>markup.' + scope + '</string>')[1].split('</dict>')[0];
      assert.ok(section.replace(/\s/g, '').includes('<key>background</key><string>' + color + '</string>'));
    }
  });
}

test('names remain data, including punctuation and non-BMP Unicode', () => {
  const name = '<x>&"\'🌙</x>';
  const theme = { ...dark, name: name + '\0\r\n\ud800\uffff' };
  assert.equal(JSON.parse(build('claude', theme).content).name, name);
  const xml = build('terminal', theme).content;
  assert.ok(xml.includes('&lt;x&gt;&amp;&quot;&apos;🌙&lt;/x&gt;'));
  assert.doesNotMatch(xml, /<x>|\0|\ud800|\uffff/);
  assert.equal(build('codex', theme).content, build('codex', dark).content);
});

test('slugs are safe filenames even on Windows', () => {
  for (const id of ['../a/b', 'C:\\bad\\name', 'CON', 'lpt1', '', '中文', 'A'.repeat(800)]) {
    for (const target of targets) {
      const { filename } = build(target, { ...dark, id });
      assert.match(filename, /^[a-z0-9-]+\.(?:codex\.txt|json|tmTheme)$/);
      assert.doesNotMatch(filename, /^(?:con|lpt1)\./i);
      assert.ok(filename.length < 100);
    }
  }
});

test('unknown targets, invalid or missing colors are rejected', () => {
  assert.throws(() => build('__proto__', dark), { name: 'RangeError' });
  for (const target of targets) {
    for (const bg of [null, undefined, '#abc', '#fff00000', '#0x0000', 'red', '#ffffff\n', ['#001122']]) {
      assert.throws(() => build(target, { ...dark, bg }), { name: 'TypeError' });
    }
  }
});
