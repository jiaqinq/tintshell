'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, readdirSync, rmdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const test = require('node:test');

const cli = resolve(__dirname, '..', 'cli.cjs');

// Exercise only this checkout's CLI. No shell, real home, user configuration,
// inherited Node preload scripts, or credential-bearing environment variables.
function run(args, input = '', expected = 0) {
  const cwd = mkdtempSync(join(tmpdir(), 'tintshell-cli-'));
  const env = {
    HOME: cwd, USERPROFILE: cwd, APPDATA: cwd, LOCALAPPDATA: cwd,
    XDG_CONFIG_HOME: cwd, XDG_CACHE_HOME: cwd, TMPDIR: cwd, TMP: cwd, TEMP: cwd,
    CODEX_HOME: cwd, CLAUDE_CONFIG_DIR: cwd
  };
  if (process.platform === 'win32') env.SystemRoot = process.env.SystemRoot;
  const label = args.join(' ');
  try {
    const result = spawnSync(process.execPath, [cli, ...args], {
      cwd, encoding: 'utf8', input, env, windowsHide: true, maxBuffer: 8*1024*1024, timeout: 10000
    });
    assert.ifError(result.error);
    assert.deepEqual(readdirSync(cwd), [], label + ' wrote files');
    assert.equal(result.status, expected, label + '\n' + result.stderr);
    if (expected === 2) {
      assert.equal(result.stdout, '', label);
      const detail = JSON.parse(result.stderr);
      assert.equal(typeof detail.error, 'string', label);
      assert.ok(detail.error.trim(), label);
    } else {
      assert.equal(result.stderr, '', label);
    }
    return result.stdout;
  } finally {
    rmdirSync(cwd);
  }
}

function palette(overrides = {}) {
  return {
    format: 'tintshell-v1',
    theme: {
      id: 'dusk', name: '示例 & <月光> 🌙', opacity: 72,
      bg: '#000000', surface: '#121212', text: '#FFFFFF', muted: '#AAAAAA',
      accent: '#AABBCC', syntax: '#D4BCFF', success: '#AAFFBB', danger: '#FFBBAA',
      ...overrides
    }
  };
}

test('list reports available presets as JSON and create returns an editable envelope', () => {
  const { presets } = JSON.parse(run(['list']));
  assert.ok(Array.isArray(presets) && presets.length >= 6);
  assert.equal(new Set(presets.map(p => p.id)).size, presets.length);
  for (const preset of presets) {
    assert.match(preset.id, /^[a-z0-9-]+$/);
    assert.ok(typeof preset.name === 'string' && preset.name.trim());
  }
  assert.ok(presets.some(p => p.id === 'dusk'));
  const raw = run(['create', 'dusk', '--name', '示例', '--accent', '#AABBCC', '--opacity', '72']);
  const { format, theme } = JSON.parse(raw);
  assert.equal(format, 'tintshell-v1');
  assert.equal(theme.id, 'dusk');
  assert.equal(theme.name, '示例');
  assert.equal(theme.accent, '#AABBCC');
  assert.equal(theme.opacity, 72);
  for (const role of ['bg', 'surface', 'text', 'muted', 'accent', 'syntax', 'success', 'danger']) {
    assert.match(theme[role], /^#[0-9a-f]{6}$/i);
  }
  const check = JSON.parse(run(['check'], raw));
  assert.equal(check.ok, true);
  assert.equal(check.failed, 0);
});

test('version flags report the package version as JSON', () => {
  const pkg = require('../package.json');
  for (const flag of ['--version', '-v', 'version']) {
    assert.deepEqual(JSON.parse(run([flag])), {name: 'TintShell', version: pkg.version});
  }
  assert.deepEqual(JSON.parse(run(['--lang', 'en', '--version'])), {name: 'TintShell', version: pkg.version});
});

test('check distinguishes contrast failures from input errors and fix can be piped back', () => {
  const low = palette({ text: '#000000', accent: '#121212' });
  const raw = '\uFEFF' + JSON.stringify(low) + '\r\n';
  const report = JSON.parse(run(['check'], raw, 1));
  assert.equal(report.ok, false);
  assert.equal(report.failed, 2);
  assert.equal(report.rows.length, 6);
  assert.deepEqual(report.rows.filter(r => !r.ok).map(r => r.key).sort(), ['accent', 'text']);
  const fixed = run(['fix'], raw);
  const updated = JSON.parse(fixed);
  assert.equal(updated.format, low.format);
  for (const key of ['name', 'id', 'opacity', 'bg', 'surface', 'muted', 'success', 'danger', 'syntax']) {
    assert.equal(updated.theme[key], low.theme[key], key);
  }
  assert.notEqual(updated.theme.text, low.theme.text);
  assert.notEqual(updated.theme.accent, low.theme.accent);
  const good = JSON.parse(run(['check'], fixed));
  assert.equal(good.ok, true);
  assert.equal(good.failed, 0);
  assert.ok(good.rows.every(r => r.ok));
  assert.deepEqual(JSON.parse(run(['fix'], fixed)), updated);
});

test('all export targets return their raw formats from BOM-prefixed stdin', () => {
  const original = palette();
  const raw = '\uFEFF' + JSON.stringify(original) + '\n';
  const desktop = run(['export', 'codex'], raw).trimEnd();
  assert.match(desktop, /^codex-theme-v1:\{[^\r\n]+\}$/);
  const payload = JSON.parse(desktop.slice('codex-theme-v1:'.length));
  assert.equal(payload.variant, 'dark');
  assert.equal(payload.theme.accent, original.theme.accent);
  assert.equal(payload.theme.surface, original.theme.bg);
  const claude = JSON.parse(run(['export', 'claude'], raw));
  assert.equal(claude.name, original.theme.name);
  assert.equal(claude.base, 'dark');
  assert.equal(claude.overrides.claude, original.theme.accent);
  const xml = run(['export', 'terminal'], raw).trimEnd();
  assert.match(xml, /^<\?xml[\s\S]*<plist version="1\.0">[\s\S]*<\/plist>$/);
  assert.ok(xml.includes('示例 &amp; &lt;月光&gt; 🌙'));
  assert.ok(xml.includes('<string>' + original.theme.accent + '</string>'));
  assert.deepEqual(JSON.parse(run(['export', 'palette'], raw)), original);
});

test('invalid commands and arguments return exit 2 and JSON only on stderr', () => {
  const validInput = JSON.stringify(palette());
  for (const args of [
    ['unknown-command'], ['create', 'missing-preset'], ['create', 'dusk', '--not-an-option', 'x'],
    ['create', 'dusk', '--accent'], ['create', 'dusk', '--accent', '#gg00ff'],
    ['create', 'dusk', '--opacity', '101'], ['create', 'dusk', '--opacity', 'abc'],
    ['export', 'unsupported']
  ]) run(args, validInput, 2);
});

test('malformed stdin, wrong format, incomplete data and invalid colors fail without output', () => {
  run(['check'], '', 2);
  run(['fix'], '{"format":', 2);
  run(['check'], JSON.stringify({ ...palette(), format: 'unknown-v9' }), 2);
  run(['export', 'palette'], JSON.stringify({ format: 'tintshell-v1', theme: {} }), 2);
  run(['export', 'codex'], JSON.stringify(palette({ danger: '#12345X' })), 2);
  run(['check'], JSON.stringify(palette({ text: null })), 2);
});

test('make reports the actual saved role, omits source media and never applies a file',()=>{
  const data={...palette(),format:'tintshell-scene-v1',target:'claude',scene:'chat',
    wall:'data:image/png;base64,YWJj',stickers:[{kind:'text',value:'UNPUBLISHED'}],
    parts:{ask:{background:'#382243',radius:15},'claude:chat:1.2':{background:'#1389AC'}},
    bindings:{'claude:chat:1.2':'ask'}};
  const result=JSON.parse(run(['make','claude'],JSON.stringify(data)));
  assert.equal(result.encoding,'utf8');
  assert.equal(JSON.parse(result.content).overrides.userMessageBackground,'#1389AC');
  assert.deepEqual(result.mapped,['claude:chat:1.2.background']);
  assert.deepEqual(result.skipped,['ask.background','ask.radius']);
  assert.doesNotMatch(result.content,/UNPUBLISHED|data:image/);
  const vsix=JSON.parse(run(['make','vsix'],JSON.stringify(palette())));
  assert.equal(vsix.encoding,'base64');
  assert.match(vsix.filename,/\.vsix$/);
  assert.equal(Buffer.from(vsix.content,'base64').readUInt32LE(),0x04034b50);
  const bundle=JSON.parse(run(['make','bundle'],JSON.stringify(data)));
  assert.match(bundle.filename,/\.zip$/);
  assert.doesNotMatch(Buffer.from(bundle.content,'base64').toString('utf8'),/UNPUBLISHED|data:image/);
  run(['make','codex'],JSON.stringify({...data,parts:{bar:{color:'blue'}}}),2);
  run(['make','unsupported'],JSON.stringify(palette()),2);
});

test('explicit language affects labels, built-in names and preview, never schema or custom names', () => {
  const en = (...args) => ['--lang','en',...args];
  const zh = (...args) => ['--lang','zh',...args];
  const created = run(en('create','dusk'));
  const original = JSON.parse(run(zh('create','dusk')));
  assert.equal(original.theme.name,'暮色山岚');
  original.theme.name='Dusk';
  assert.deepEqual(JSON.parse(created), original);
  assert.equal(JSON.parse(run(en('agents'))).targets['vscode-settings'],'VS Code settings');
  assert.equal(JSON.parse(run(en('pick','tidal-night'))).theme.name,'Tidal Night');
  assert.equal(JSON.parse(run(en('check'), created)).rows[0].label,'Text');
  assert.equal(JSON.parse(run(en('edit','--name','背景'), created)).theme.name,'背景');
  assert.match(JSON.parse(run(zh('--help'))).commands.create,/预设/);
  assert.match(run(en('preview'),created),/<body [^>]*data-locale="en"/);
  assert.equal(run(zh('schema')),run(en('schema')));
  run(['--lang','fr','list'],'',2);
});

test('full project export preserves its source while pick and gallery omit the media', () => {
  const data=JSON.parse(run(['scene','aurora-station']));
  assert.equal(data.origin,'aurora-station');
  assert.equal(data.format,'tintshell-scene-v1');
  assert.match(data.wall,/^data:image\/gif/);
  assert.ok(data.stickers.length&&Object.keys(data.parts).length);
  assert.doesNotMatch(run(['gallery'])+run(['pick','aurora-station']),/data:image|data:video/);
  run(['scene','tidal-night'],'',2);
});
