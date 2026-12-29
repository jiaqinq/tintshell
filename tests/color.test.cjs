'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const color = require('../color.js');
const { contrast, mix, fromPixels, repair } = color;
const pixels = (...samples) => new Uint8ClampedArray(samples.flat());
const black = [0, 0, 0, 255];
const white = [255, 255, 255, 255];
const blue = [30, 60, 238, 255];
const orange = [238, 100, 15, 255];

function checkTheme(theme) {
  const roles = ['bg', 'surface', 'text', 'muted', 'accent', 'success', 'danger', 'syntax'];
  assert.deepEqual(Object.keys(theme).sort(), roles.sort());
  for (const name of roles) assert.match(theme[name], /^#[0-9a-f]{6}$/i);
  assert.notEqual(theme.surface, theme.bg);
  for (const key of ['text', 'muted', 'accent', 'success', 'danger', 'syntax']) {
    for (const bg of ['bg', 'surface']) {
      assert.ok(contrast(theme[key], theme[bg]) >= (key === 'muted' ? 3 : 4.5), key + ' vs ' + bg);
    }
  }
}

test('CommonJS and standalone classic script expose the same API', () => {
  assert.equal(globalThis.SkinColor, color);
  const page = {};
  vm.runInNewContext(fs.readFileSync(require.resolve('../color.js'), 'utf8'), page);
  assert.deepEqual(Object.keys(page.SkinColor), Object.keys(color));
  assert.equal(page.SkinColor.fromPixels(blue).accent, fromPixels(blue).accent);
});

test('WCAG contrast and sRGB interpolation handle exact thresholds and endpoints', () => {
  assert.equal(contrast('#000000', '#FFFFFF'), 21);
  assert.equal(contrast('#abcdef', '#ABCDEF'), 1);
  assert.equal(contrast('#777777', '#ffffff'), contrast('#ffffff', '#777777'));
  assert.ok(contrast('#777777', '#ffffff') < 4.5);
  assert.ok(contrast('#767676', '#ffffff') >= 4.5);
  assert.equal(mix('#112233', '#ffffff', 0), '#112233');
  assert.equal(mix('#112233', '#ffffff', 1), '#ffffff');
  assert.equal(mix('#ffffff', '#000000', 0.5), '#808080');
  assert.equal(mix('#ff0000', '#0000ff', 0.25), '#bf0040');
});

test('auto follows image lightness and light/dark override it', () => {
  const dark = fromPixels(pixels(black, black, blue));
  const light = fromPixels(pixels(white, white, blue));
  assert.ok(contrast(dark.bg, '#ffffff') > 10);
  assert.ok(contrast(light.bg, '#000000') > 10);
  assert.deepEqual(dark, fromPixels(pixels(black, black, blue), 'dark'));
  assert.deepEqual(light, fromPixels(pixels(white, white, blue), 'light'));
  assert.ok(contrast(fromPixels(white, 'dark').bg, '#ffffff') > 10);
  assert.ok(contrast(fromPixels(black, 'light').bg, '#000000') > 10);
});

test('chromatic samples survive neutral surroundings and inform the second hue', () => {
  const data = pixels(white, black, white, white, white, blue, blue, blue, orange);
  const copy = data.slice();
  for (const mode of ['light', 'dark']) {
    const theme = fromPixels(data, mode);
    const channel = (hex, start) => parseInt(hex.slice(start, start + 2), 16);
    assert.ok(channel(theme.accent, 5) > channel(theme.accent, 1) + 45);
    assert.ok(channel(theme.syntax, 1) > channel(theme.syntax, 5) + 45);
    checkTheme(theme);
  }
  assert.deepEqual(data, copy);
});

test('transparent pixels are ignored and translucent ones contribute by coverage', () => {
  const invisible = [255, 0, 0, 0];
  assert.deepEqual(fromPixels(pixels(invisible)), fromPixels([]));
  assert.deepEqual(fromPixels(pixels(invisible, blue)), fromPixels(pixels(blue)));
  const faint = [255, 255, 255, 8];
  assert.deepEqual(fromPixels(pixels(black, faint, faint, faint)), fromPixels(black));
});

test('empty, grayscale, saturated and 144px thumbnail inputs are deterministic and readable', () => {
  const photo = Uint8ClampedArray.from({ length: 144 * 144 * 4 }, (_, i) =>
    i % 4 === 3 ? 255 : (i * 73 + Math.floor(i / 49)) % 256);
  for (const data of [pixels(), pixels(black), pixels(white), pixels([122, 122, 122, 255]),
    pixels([255, 255, 0, 255]), pixels([0, 255, 255, 255]), photo]) {
    for (const mode of ['auto', 'light', 'dark']) {
      const theme = fromPixels(data, mode);
      checkTheme(theme);
      assert.deepEqual(theme, fromPixels(data, mode));
      assert.deepEqual(theme, repair(theme));
    }
  }
});

test('repair preserves metadata and all readable colors, fixing only failures on either layer', () => {
  const source = Object.freeze({
    name: 'studio', bg: '#FFFFFF', surface: '#EEEEEE', text: '#000000', muted: '#808080',
    accent: '#767676', danger: '#FFAAAA', syntax: '#400077', success: '#117711',
  });
  const result = repair(source);
  assert.notEqual(result, source);
  for (const key of ['name', 'bg', 'surface', 'text', 'muted', 'syntax', 'success']) {
    assert.equal(result[key], source[key]);
  }
  for (const key of ['accent', 'danger']) {
    assert.notEqual(result[key], source[key]);
    assert.ok(contrast(result[key], result.bg) >= 4.5);
    assert.ok(contrast(result[key], result.surface) >= 4.5);
  }
  assert.deepEqual(repair(result), result);
});

test('repair retains opposite backgrounds when feasible and resolves incompatible ones', () => {
  for (const [bg, surface] of [['#000000', '#ffffff'], ['#222222', '#eeeeee'], ['#eeeeee', '#222222']]) {
    const theme = repair({ ...fromPixels(blue), bg, surface });
    assert.equal(theme.bg, bg);
    if (bg === '#000000') assert.equal(theme.surface, surface);
    else assert.notEqual(theme.surface, surface);
    checkTheme(theme);
    assert.deepEqual(repair(theme), theme);
  }
});
