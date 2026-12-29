'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const api = require('../terminal-pack.js');
const { files } = api;
const { presets } = require('../palette.js');

// In-memory fixtures. Exercise package structure and bytes without launching
// a terminal, evaluating Lua, installing anything or reading user settings.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const gif = Buffer.from('47494638396101000100800000000000ffffff' +
  '21f904000a0000002c0000000001000100000202440100' +
  '21f904000a0000002c00000000010001000002024c01003b', 'hex');
const wall = Object.freeze({ name: 'wall.png', data: png, wall: true });
const decal = Object.freeze({ name: 'layer-3.gif', data: gif, wall: false,
  x: 14, y: 83, size: 20, opacity: 75, aspect: 2 });
const theme = presets[0];

test('classic scripts and Node produce the same portable bundle', () => {
  assert.equal(globalThis.TintWez, api);
  const page = vm.createContext({});
  for (const file of ['palette.js', 'host-exports.js', 'formats.js', 'terminal-pack.js']) {
    vm.runInContext(readFileSync(require.resolve('../' + file), 'utf8'), page);
  }
  for (const palette of presets) {
    const archive = files(palette, [wall, decal]);
    const browser = page.TintWez.files(palette, [wall, decal]);
    assert.deepEqual(Object.keys(browser), Object.keys(archive));
    assert.equal(browser['wezterm.lua'], archive['wezterm.lua']);
    assert.equal(browser['README.txt'], archive['README.txt']);
    assert.deepEqual(Buffer.from(browser['assets/layer-3.gif']), gif);
  }
});

test('colors use the standard 16 ANSI slots and the selected foreground, background and cursor', () => {
  const groups = ['black', 'red', 'green', 'yellow', 'blue', 'purple', 'cyan', 'white'];
  for (const palette of presets) {
    const pack = files(palette);
    assert.deepEqual(Object.keys(pack), ['wezterm.lua', 'README.txt']);
    const lua = pack['wezterm.lua'];
    const wt = JSON.parse(globalThis.HostExports.build('windows-terminal', palette).content);
    const line = value => "'" + value.toUpperCase() + "'";
    const normal = groups.map(key => line(wt[key]));
    const bright = groups.map(key => line(wt['bright' + key[0].toUpperCase() + key.slice(1)]));
    assert.ok(lua.includes('ansi = { ' + normal.join(', ') + ' }'));
    assert.ok(lua.includes('brights = { ' + bright.join(', ') + ' }'));
    assert.ok(lua.includes('foreground = ' + line(palette.text)));
    assert.ok(lua.includes('background = ' + line(palette.bg)));
    assert.ok(lua.includes('cursor_bg = ' + line(palette.accent)));
    assert.ok(lua.includes('source = { Color = ' + line(palette.bg)));
    assert.doesNotMatch(lua, /File =/);
  }
});

test('asset order follows composition, with centered cover and independent percentage offsets', () => {
  const layers = Object.freeze([wall, decal, { ...decal, name: 'layer-1.png', data: png, x: 100, y: 0 }]);
  const pack = files(theme, layers, { viewportAspect: 1.5 });
  assert.deepEqual(Object.keys(pack), ['wezterm.lua', 'README.txt',
    'assets/wall.png', 'assets/layer-3.gif', 'assets/layer-1.png']);
  const lua = pack['wezterm.lua'];
  const assets = [...lua.matchAll(/File = wezterm\.config_dir \.\. '\/(assets\/[^']+)'/g)].map(m => m[1]);
  assert.deepEqual(assets, Object.keys(pack).slice(2));
  assert.ok(lua.indexOf('Color =') < lua.indexOf('File ='));
  assert.match(lua, /width = 'Cover', height = 'Cover'/);
  assert.match(lua, /opacity = 0\.26,/);
  assert.match(lua, /width = '20%', height = '15%'/);
  assert.match(lua, /horizontal_offset = '-36%', vertical_offset = '33%'/);
  assert.match(lua, /horizontal_offset = '50%', vertical_offset = '-50%'/);
  assert.match(lua, /opacity = 0\.75,/);
  assert.equal(lua.match(/repeat_x = 'NoRepeat', repeat_y = 'NoRepeat'/g).length, 3);
  assert.equal(lua.match(/horizontal_align = 'Center', vertical_align = 'Middle'/g).length, 3);
});

test('fixed pixel mode retains the image ratio and percentage anchoring', () => {
  const lua = files(theme, [decal], { referenceWidth: 960 })['wezterm.lua'];
  assert.match(lua, /width = 192, height = 96,/);
  assert.match(lua, /horizontal_offset = '-36%', vertical_offset = '33%'/);
});

test('GIF bytes retain both frames and do not leak bytes outside a supplied view', () => {
  const source = Buffer.concat([Buffer.from('before'), gif, Buffer.from('after')]);
  const view = source.subarray(6, 6 + gif.length);
  const raw = files(theme, [{ ...decal, data: view }])['assets/layer-3.gif'];
  source.fill(0);
  assert.ok(raw instanceof Uint8Array);
  assert.equal(raw.buffer.byteLength, gif.byteLength);
  assert.deepEqual(Buffer.from(raw), gif);
});

test('zero opacity and zero-sized decals leave no image data in the output', () => {
  const hidden = [{ ...wall, opacity: 0 }, { ...decal, size: 0 }, { ...decal, opacity: 0 }];
  assert.deepEqual(files(theme, hidden), files(theme, []));
});

test('only the guide contains launch instructions and user text stays out of Lua', () => {
  const pack = files({ ...theme, name: "My 'theme' \\ custom", id: 'not/a/path' }, [wall]);
  assert.deepEqual(pack, files(theme, [wall]));
  assert.match(pack['README.txt'], /wezterm --config-file "\.\/wezterm\.lua" start --always-new-process/);
  assert.match(pack['wezterm.lua'], /^local wezterm = require 'wezterm'\n\nreturn \{/);
  assert.doesNotMatch(pack['wezterm.lua'], /https?:|os\.|io\.|dofile|loadfile|wezterm\.on|spawn|default_prog|launch_menu|keys =|window_background/);
});

test('bad paths, duplicate files, empty byte data and invalid dimensions fail before packaging', () => {
  for (const name of ['../a.png', 'folder/layer-1.png', 'wall.lua', 'layer-2.png\n', "layer-'2.gif", '__proto__', ['wall.png']]) {
    assert.throws(() => files(theme, [{ ...decal, name }]), TypeError);
  }
  for (const data of [null, 'gif', [1, 2], new Uint8Array(), new Uint16Array(4)]) {
    assert.throws(() => files(theme, [{ ...decal, data }]), TypeError);
  }
  assert.throws(() => files(theme, [decal, decal]), /重复/);
  for (const part of [{ x: -1 }, { y: 101 }, { opacity: '30' }, { size: NaN }, { aspect: 0 }]) {
    assert.throws(() => files(theme, [{ ...decal, ...part }]), RangeError);
  }
  assert.throws(() => files(theme, [], { viewportAspect: 0 }), RangeError);
  assert.throws(() => files(theme, [], { referenceWidth: Infinity }), RangeError);
});

test('GIF wallpaper and full-window video frames retain order, opacity and placement', () => {
  const pack = files(theme, [
    {name:'wall.gif', data:gif, wall:true},
    {name:'layer-1.gif', data:gif, wall:true, opacity:43},
    {...decal, size:150, aspect:1.5}
  ], {viewportAspect:1.5});
  assert.deepEqual(Object.keys(pack).slice(2), ['assets/wall.gif','assets/layer-1.gif','assets/layer-3.gif']);
  const lua = pack['wezterm.lua'];
  assert.equal((lua.match(/width = 'Cover', height = 'Cover'/g)||[]).length, 2);
  assert.match(lua,/opacity = 0\.43,/);
  assert.match(lua,/width = '150%', height = '150%'/);
  assert.match(lua,/horizontal_offset = '-36%', vertical_offset = '33%'/);
  assert.deepEqual(Buffer.from(pack['assets/wall.gif']),gif);
  assert.throws(()=>files(theme,[{...decal,size:201}]),RangeError);
  assert.match(pack['README.txt'],/视频、动态 WebP/);
});

test('per-frame timing is preserved in GIF assets and invalid delays are rejected', () => {
  const {encode} = require('../motion-gif.js');
  const frames = [new Uint8ClampedArray([0,0,0,255]),new Uint8ClampedArray([255,255,255,255])];
  const data = Buffer.from(encode(1,1,frames,[12,27]));
  const header = Buffer.from([0x21,0xf9,4,9]);
  const first=data.indexOf(header),second=data.indexOf(header,first+1);
  assert.ok(first>0 && second>first);
  assert.equal(data.readUInt16LE(first+4),12);
  assert.equal(data.readUInt16LE(second+4),27);
  for(const delays of [[12],[12,27,31],[12,NaN],[0,3],[-2,13],[3,65536]]){
    assert.throws(()=>encode(1,1,frames,delays),RangeError);
  }
});
