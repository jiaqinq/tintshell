'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const test = require('node:test');
require('../lang.js');
require('../color.js');
const palette = require('../palette.js');
require('../studio.js');
require('../stickers.js');
require('../reaction.js');
require('../zip.js');
require('../dsh-pack.js');

const theme = palette.presets[0];
const png = 'data:image/png;base64,AAAA';
const gif = 'data:image/gif;base64,AAAA';
const video = 'data:video/mp4;base64,AAAA';

function unpack(result) {
  assert.equal(result.filename, 'tintshell-dsh.zip');
  const bytes = Buffer.from(result.content), files = {};
  for (let at = 0; bytes.readUInt32LE(at) === 0x04034b50;) {
    const size = bytes.readUInt32LE(at + 18), nameLength = bytes.readUInt16LE(at + 26);
    const name = bytes.toString('utf8', at + 30, at + 30 + nameLength);
    at += 30 + nameLength + bytes.readUInt16LE(at + 28);
    files[name] = bytes.subarray(at, at + size);
    at += size;
  }
  return files;
}

function payloadOf(clientSource) {
  const encoded = clientSource.match(/\)\(JSON\.parse\(("(?:[^"\\]|\\.)*")\)/)[1];
  return JSON.parse(JSON.parse(encoded));
}

function runClient(clientSource) {
  let moduleDef;
  const window = {
    __ModuleLoader__: {load(def) { moduleDef = def; }},
    matchMedia: () => ({matches: false})
  };
  const document = {documentElement: {lang: 'en'}, body: {}};
  vm.runInNewContext(clientSource, {window, document, navigator: {language: 'en'}, atob});
  assert.equal(moduleDef.id, 'tintshell-dsh');
  let hookState = [], hookIndex = 0;
  const React = {
    createElement(type, props, ...children) { return {type, props: props || {}, children}; },
    useState(initial) {
      const index = hookIndex++;
      if (!(index in hookState)) hookState[index] = typeof initial === 'function' ? initial() : initial;
      return [hookState[index], value => { hookState[index] = typeof value === 'function' ? value(hookState[index]) : value; }];
    }
  };
  const fakeRequire = name => {
    if (name === 'react') return React;
    if (name === 'react-dom') return {createPortal: (element, container) => ({portal: true, element, container})};
    throw Error('Unexpected module ' + name);
  };
  const module = moduleDef.factory(fakeRequire);
  let dock;
  module.apply({slots: {inject(name, callback) { assert.equal(name, 'conversation.input.dock'); callback(); }, register(meta, component) { assert.equal(meta.id, 'tintshell-dsh'); dock = component; }}});
  const render = () => { hookIndex = 0; return dock(); };
  return {render};
}

function nodes(node, output = []) {
  if (!node || typeof node !== 'object') return output;
  if (node.portal) {
    output.push(node);
    nodes(node.element, output);
    return output;
  }
  output.push(node);
  for (const child of node.children || []) nodes(child, output);
  return output;
}

test('DSH bundle carries a manifest, inert entry point, and escaped appearance data', () => {
  const files = unpack(TintDSH.build({theme: {...theme, name: '<img src=x>'}, shown: true}));
  assert.deepEqual(Object.keys(files).sort(), ['README.md', 'client.js', 'cordis.patch.yml', 'index.js', 'package.json']);
  const manifest = JSON.parse(files['package.json']);
  assert.equal(manifest.name, 'tintshell-dsh');
  assert.equal(manifest.main, 'index.js');
  assert.deepEqual(manifest.exports, {'.': './index.js', './client': './client.js'});
  assert.equal(files['index.js'].toString(), 'export function apply() {}\n');
  assert.match(files['client.js'].toString(), /^\(function client\(/);
  assert.ok(!files['client.js'].toString().includes('<img src=x>'));
  const payload = payloadOf(files['client.js'].toString());
  assert.equal(payload.theme.name, '<img src=x>');
  const expectedSlider = TintReaction.preset(false);
  for (const step of expectedSlider.steps) step.wall = null;
  assert.deepEqual(payload.slider, expectedSlider);
  assert.equal(payload.wall, null);
});

test('DSH bundle validates media, hidden wallpapers, and embedded art', () => {
  const original = palette.art.dusk;
  palette.art.dusk = 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=';
  try {
    const paletteFiles = unpack(TintDSH.build({theme, shown: true}));
    const palettePayload = payloadOf(paletteFiles['client.js'].toString());
    assert.equal(palettePayload.art.dusk, palette.art.dusk);
    assert.equal(palettePayload.wall, palette.art.dusk);
    assert.equal(palettePayload.motion, false);
    assert.equal(palettePayload.poster, null);
  } finally {
    palette.art.dusk = original;
  }
  assert.throws(() => TintDSH.build({theme, wall: 'https://example.invalid/wall.png'}), /Invalid wallpaper/);
  assert.throws(() => TintDSH.build({theme, wall: png, wallPoster: 'javascript:alert(1)'}), /Invalid wallpaper/);
  const hidden = unpack(TintDSH.build({theme, wall: png, wallPoster: png, shown: false}));
  const hiddenPayload = payloadOf(hidden['client.js'].toString());
  assert.equal(hiddenPayload.wall, null);
  assert.equal(hiddenPayload.poster, null);
});

test('generated DSH client renders slider steps, stickers, motion, and locale labels', () => {
  const scene = {
    theme: {...theme, name: 'Dusk'},
    wall: png, wallPoster: png, shown: true, motion: true,
    stickers: [
      {kind: 'text', value: 'Hello', x: 30, y: 40, angle: 15, opacity: 80, size: 8, behind: false, fx: 'swing', ink: '#ffee33'},
      {kind: 'image', value: png, x: 70, y: 20, angle: 0, opacity: 90, size: 10, behind: false, fx: 'float', ink: '#ffffff'},
      {kind: 'video', value: video, poster: png, x: 20, y: 70, angle: 0, opacity: 100, size: 12, behind: false, fx: 'pulse', ink: '#ffffff'},
      {kind: 'image', value: gif, x: 80, y: 80, angle: 0, opacity: 50, size: 5, behind: true, fx: 'none', ink: '#ffffff'}
    ],
    reaction: {
      style: 'wire', value: 1,
      steps: [
        {label: 'One', icon: '☾', color: '#112233', wall: null, portrait: null},
        {label: 'Two', icon: '✦', color: '#445566', wall: null, portrait: null},
        {label: 'Three', icon: '☀', color: '#778899', wall: null, portrait: null}
      ]
    }
  };
  const files = unpack(TintDSH.build(scene));
  const clientSource = files['client.js'].toString();
  const payload = payloadOf(clientSource);
  assert.equal(payload.slider.steps.length, 3);
  assert.equal(payload.stickers.length, 4);
  const {render} = runClient(clientSource);
  const tree = render();
  const all = nodes(tree);
  const range = all.find(node => node.type === 'input' && node.props.type === 'range');
  assert.equal(range.props['aria-label'], 'Visual theme');
  assert.equal(range.props['aria-valuetext'], 'Two');
  assert.equal(range.props.value, 1);
  assert.equal(range.props.max, 2);
  assert.equal(all.find(node => node.type === 'strong').children[0], 'Two');
  assert.equal(all.find(node => node.type === 'small').children.join(''), '2 / 3');
  assert.equal(all.find(node => node.type === 'span' && node.props.style && node.props.style.fontSize === 26).children[0], '✦');
  const motionButton = all.find(node => node.type === 'button');
  assert.equal(motionButton.props['aria-label'], 'Media motion');
  assert.equal(motionButton.props['aria-pressed'], true);
  assert.equal(motionButton.children[0], 'Ⅱ');
  assert.equal(all.filter(node => node.type === 'video').length, 1);
  assert.equal(all.filter(node => node.type === 'img').length >= 3, true);
  assert.equal(all.find(node => node.type === 'span' && node.children?.[0] === 'Hello').props.style.color, '#ffee33');

  range.props.onChange({currentTarget: {value: '2'}});
  const moved = render();
  const movedAll = nodes(moved);
  assert.equal(movedAll.find(node => node.type === 'input' && node.props.type === 'range').props.value, 2);
  assert.equal(movedAll.find(node => node.type === 'strong').children[0], 'Three');
  assert.equal(movedAll.find(node => node.type === 'small').children.join(''), '3 / 3');
  assert.equal(movedAll.find(node => node.type === 'input' && node.props.type === 'range').props.style.background.includes('linear-gradient'), true);

  movedAll.find(node => node.type === 'button').props.onClick();
  const paused = nodes(render());
  assert.equal(paused.find(node => node.type === 'button').props['aria-pressed'], false);
  assert.equal(paused.find(node => node.type === 'button').children[0], '▷');
  assert.equal(paused.filter(node => node.type === 'video').length, 0);
  assert.equal(paused.filter(node => node.type === 'img').length >= 3, true);
});

test('generated DSH client falls back without portals and switches labels to Chinese', () => {
  const files = unpack(TintDSH.build({theme, shown: false, motion: false}));
  const clientSource = files['client.js'].toString();
  let moduleDef;
  const window = {__ModuleLoader__: {load(def) { moduleDef = def; }}, matchMedia: () => ({matches: false})};
  const document = {documentElement: {lang: 'zh-CN'}, body: {}};
  vm.runInNewContext(clientSource, {window, document, navigator: {language: 'zh-CN'}, atob});
  let hookState = [], hookIndex = 0;
  const React = {
    createElement(type, props, ...children) { return {type, props: props || {}, children}; },
    useState(initial) { const index = hookIndex++; if (!(index in hookState)) hookState[index] = typeof initial === 'function' ? initial() : initial; return [hookState[index], value => { hookState[index] = value; }]; }
  };
  const module = moduleDef.factory(name => { if (name === 'react') return React; throw Error('react-dom should be optional'); });
  let dock;
  module.apply({slots: {inject(name, callback) { callback(); }, register(meta, component) { dock = component; }}});
  hookIndex = 0;
  const all = nodes(dock());
  assert.equal(all.find(node => node.type === 'input' && node.props.type === 'range').props['aria-label'], '切换外观');
  assert.equal(all.find(node => node.type === 'button').props['aria-label'], '动态素材');
  assert.equal(all.some(node => node.portal), false);
  assert.equal(all.filter(node => node.type === 'img').length, 0);
});
