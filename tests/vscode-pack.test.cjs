'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const {presets} = require('../palette.js');
const host = require('../host-exports.js');
require('../editor-exports.js');
require('../zip.js');
require('../vscode-pack.js');

const vsix = globalThis.TintVSIX;
const dark = presets[0];
const light = presets[1];
const token = (theme, scope) => theme.tokenColors.find(r => r.scope.includes(scope)).settings.foreground;

// Inspect the real archive using its central directory, without unpacking
// anything to disk or invoking VS Code. TintZip uses uncompressed entries.
function entries(bytes) {
  assert.ok(bytes instanceof Uint8Array);
  const buf = Buffer.from(bytes);
  const end = buf.length - 22;
  assert.equal(buf.readUInt32LE(end), 0x06054b50);
  assert.equal(buf.readUInt16LE(end + 10), 4);
  const files = new Map();
  let pos = buf.readUInt32LE(end + 16);
  while (pos < end) {
    assert.equal(buf.readUInt32LE(pos), 0x02014b50);
    assert.equal(buf.readUInt16LE(pos + 10), 0);
    const size = buf.readUInt32LE(pos + 24);
    const length = buf.readUInt16LE(pos + 28);
    const name = buf.toString('utf8', pos + 46, pos + 46 + length);
    const local = buf.readUInt32LE(pos + 42);
    assert.equal(buf.readUInt32LE(local), 0x04034b50);
    assert.equal(buf.toString('utf8', local + 30, local + 30 + length), name);
    const start = local + 30 + length + buf.readUInt16LE(local + 28);
    files.set(name, buf.toString('utf8', start, start + size));
    pos += 46 + length + buf.readUInt16LE(pos + 30) + buf.readUInt16LE(pos + 32);
  }
  assert.equal(pos, end);
  assert.deepEqual([...files.keys()].sort(), [
    '[Content_Types].xml', 'extension.vsixmanifest', 'extension/package.json', 'extension/themes/tintshell-color-theme.json'
  ]);
  return files;
}

test('each preset retains the existing theme and settings objects with no part overrides', () => {
  for (const preset of presets) {
    const t = Object.freeze({...preset});
    assert.deepEqual(vsix.theme(t), JSON.parse(host.build('vscode', t).content));
    assert.deepEqual(vsix.settings(t), JSON.parse(EditorExports.build('vscode-settings', t).content));
    assert.deepEqual(vsix.project(t).used, []);
    assert.equal(vsix.project(t).theme.opacity, 100);
  }
});

test('declarative dark and light VSIX metadata and theme file resolve inside the archive', () => {
  for (const [t, uiTheme] of [[dark, 'vs-dark'], [light, 'vs']]) {
    const parts = {ask: {background: '#445566'}};
    const {filename, mime, content} = vsix.build(t, parts);
    assert.match(filename, /^tintshell-theme-[0-9a-f]{8}\.vsix$/);
    assert.equal(mime, 'application/vsix');
    const files = entries(content);
    const pkg = JSON.parse(files.get('extension/package.json'));
    assert.deepEqual(Object.keys(pkg).sort(), ['categories','contributes','description','displayName','engines','name','publisher','version']);
    assert.deepEqual(Object.keys(pkg.contributes), ['themes']);
    assert.deepEqual(pkg.categories, ['Themes']);
    assert.equal(pkg.contributes.themes.length, 1);
    const item = pkg.contributes.themes[0];
    assert.equal(item.label, t.name);
    assert.equal(item.uiTheme, uiTheme);
    assert.equal(item.path, './themes/tintshell-color-theme.json');
    const theme = JSON.parse(files.get('extension/' + item.path.slice(2)));
    assert.deepEqual(theme, vsix.theme(t, parts));
    assert.equal(theme.colors['chat.requestBubbleBackground'], '#445566');
    const manifest = files.get('extension.vsixmanifest');
    assert.ok(manifest.includes('Id="' + pkg.name + '" Version="' + pkg.version + '" Publisher="' + pkg.publisher + '"'));
    assert.ok(manifest.includes('Id="Microsoft.VisualStudio.Code.Engine" Value="' + pkg.engines.vscode + '"'));
    assert.match(manifest, /<InstallationTarget Id="Microsoft\.VisualStudio\.Code"/);
    assert.match(manifest, /<Asset Type="Microsoft\.VisualStudio\.Code\.Manifest" Path="extension\/package\.json"/);
    assert.match(files.get('[Content_Types].xml'), /Extension="vsixmanifest" ContentType="text\/xml"/);
    assert.match(files.get('[Content_Types].xml'), /Extension="json" ContentType="application\/json"/);
  }
});

test('project reports resolved colors and only actual writes, including precedence and ignored styling', () => {
  const parts = Object.freeze({
    ask: Object.freeze({background: '#ab12ab', color: '#112233', borderColor: '#AACC00', radius: 23}),
    answer: {color: '#C0FFEE'}, input: {background: '#030405', borderColor: '#050608'},
    nav: {background: '#101122'}, code: {background: '#FFFFFF', color: '#101010'},
    send: {background: '#000000'}, footer: {color: '#110000'}, status: {color: '#220000'},
    'cursor:chat:1.3': {color: '#555555'}, slider: {thumb: '#777777'}, lights: {opacity: 20}
  });
  const view = vsix.project(dark, parts);
  assert.deepEqual(view.used.sort(), [
    'answer.color', 'ask.background', 'ask.borderColor', 'code.background', 'code.color',
    'input.background', 'input.borderColor', 'nav.background', 'send.background', 'status.color'
  ]);
  assert.equal(view.theme.bg, '#FFFFFF');
  assert.equal(view.theme.text, '#101010');
  assert.equal(view.theme.surface, '#101122');
  assert.equal(view.theme.opacity, 100);
  assert.deepEqual(view.parts.ask, {background:'#AB12AB', borderColor:'#AACC00'});
  assert.equal(view.parts.send.color, '#FFFFFF');
  assert.equal(view.parts.footer, undefined);
  const theme = vsix.theme(dark, parts);
  const c = theme.colors;
  assert.equal(theme.type, 'light');
  assert.equal(token(theme, 'variable'), '#101010');
  assert.equal(c['statusBar.foreground'], '#220000');
  assert.equal(c['chat.requestBackground'], '#AB12AB');
  assert.equal(c['chat.requestBubbleBackground'], '#AB12AB');
  assert.equal(c['chat.requestBorder'], '#AACC00');
  assert.equal(c['inlineChat.foreground'], '#C0FFEE');
  assert.equal(c['activeSessionView.foreground'], '#C0FFEE');
  assert.equal(c['inlineChatInput.border'], '#050608');
  assert.equal(c['agentsChatInput.background'], '#030405');
  assert.equal(c['input.background'], '#030405');
  assert.equal(c['chat.requestForeground'], undefined);
  assert.deepEqual(vsix.settings(dark, parts), {
    'workbench.colorCustomizations': c, 'editor.tokenColorCustomizations': {textMateRules: theme.tokenColors}
  });
});

test('every reported component write actually affects the output, including overlapping controls', () => {
  const fields = {color:'#100001',background:'#100002',borderColor:'#100003',shadowColor:'#100004'};
  const ids = 'frame bar title body nav ask answer block code keyword func added removed input send footer effortLabel ' +
    'slider permission menu option active string error icons toolbar file reactions status';
  const parts = Object.fromEntries(ids.split(' ').map(group => [group, fields]));
  const before = JSON.stringify(vsix.theme(dark, parts));
  const used = new Set(vsix.project(dark, parts).used);
  for (const group of Object.keys(parts)) {
    for (const key of Object.keys(fields)) {
      const id = group + '.' + key;
      const changed = {...parts, [group]: {...fields, [key]: '#FFC0CB'}};
      assert.equal(used.has(id), before !== JSON.stringify(vsix.theme(dark, changed)), id);
    }
  }
});

test('syntax colors and diff colors remain independent even where the original TextMate rules were shared', () => {
  const parts = {
    string: {color: '#010101'}, error: {color: '#020202'}, keyword: {color: '#030303'}, func: {color: '#040404'},
    added: {color: '#050505', background: '#060606'}, removed: {color: '#070707', background: '#080808'}
  };
  const theme = vsix.theme(dark, parts);
  assert.equal(token(theme, 'string'), '#010101');
  assert.equal(token(theme, 'invalid'), '#020202');
  assert.equal(token(theme, 'keyword'), '#030303');
  assert.equal(token(theme, 'entity.name.function'), '#040404');
  assert.equal(token(theme, 'markup.inserted'), '#050505');
  assert.equal(token(theme, 'markup.deleted'), '#070707');
  assert.equal(theme.colors['chat.linesAddedForeground'], '#050505');
  assert.equal(theme.colors['chat.linesRemovedForeground'], '#070707');
  assert.equal(theme.colors['diffEditor.insertedLineBackground'], '#06060618');
  assert.equal(theme.colors['diffEditor.removedTextBackground'], '#08080838');
  assert.equal(token(vsix.theme(dark, {string: parts.string}), 'markup.inserted'), dark.success);
  assert.equal(token(vsix.theme(dark, {removed: parts.removed}), 'invalid'), dark.danger);
  assert.equal(new Set(vsix.project(dark, parts).used).size, 8);
});

test('Unicode labels are escaped in XML, never used as paths, and no project media or arbitrary keys are embedded', () => {
  const t = {...dark, name: '../晴 & <云> "雪" 🌳', stickers: ['secret-media'], wall: 'secret-wall'};
  const one = vsix.build(t, {unknown:{background:'secret-data'}});
  const files = entries(one.content);
  assert.equal(JSON.parse(files.get('extension/package.json')).contributes.themes[0].label, t.name);
  assert.match(files.get('extension.vsixmanifest'), /晴 &amp; &lt;云&gt; &quot;雪&quot; 🌳/);
  assert.doesNotMatch(files.get('extension.vsixmanifest'), /<云>/u);
  assert.doesNotMatch([...files.values()].join(''), /secret-/);
  assert.deepEqual(vsix.build(t).content, one.content);
  assert.notEqual(vsix.build(t, {ask: {background: '#4280BA'}}).filename, one.filename);
  assert.throws(() => vsix.build(t, {ask: {background:'red'}}), /ask.background/);
  assert.throws(() => vsix.theme({...t, text:'not a color'}));
});

test('ordinary browser scripts produce identical bytes without Node globals, clients, DOM, or network', () => {
  const browser = {TextEncoder, Uint8Array};
  for (const file of ['palette.js', 'host-exports.js', 'zip.js', 'vscode-pack.js']) {
    runInNewContext(readFileSync(require.resolve('../' + file), 'utf8'), browser, {filename:file});
  }
  const parts = {func: {color:'#AACCB0'}};
  assert.deepEqual(browser.TintVSIX.build(dark, parts).content, vsix.build(dark, parts).content);
});
