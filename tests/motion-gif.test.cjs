'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');
const api = require('../motion-gif.js');
const { encode } = api;
const rgba = (...values) => new Uint8ClampedArray(values);

// Decode the GIF subset produced here, including LZW width changes and
// dictionary resets. A header alone would not prove the frames are readable.
function decompress(data, min, count) {
  const clear = 2 ** min;
  const pixels = [];
  let width = min + 1, previous, table, bit = 0, resets = 0;
  while (bit + width <= data.length * 8) {
    let code = 0;
    for (let n = 0; n < width; n++, bit++) {
      code += ((data[bit >> 3] >> (bit % 8)) & 1) * 2 ** n;
    }
    if (code === clear) {
      resets++;
      table = Array.from({ length: clear }, (_, index) => [index]);
      table.push(null, null);
      previous = null;
      width = min + 1;
      continue;
    }
    if (code === clear + 1) {
      assert.equal(pixels.length, count);
      return { pixels, resets };
    }
    assert.ok(code <= table.length);
    const entry = code === table.length ? previous.concat(previous[0]) : table[code];
    pixels.push(...entry);
    assert.ok(pixels.length <= count);
    if (previous && table.length < 4096) {
      table.push(previous.concat(entry[0]));
      if (table.length === 2 ** width && width < 12) width++;
    }
    previous = entry;
  }
  assert.fail('Missing GIF end code');
}

function parse(bytes) {
  const data = Buffer.from(bytes);
  let cursor = 0;
  const take = n => {
    const result = data.subarray(cursor, cursor + n);
    assert.equal(result.length, n);
    cursor += n;
    return result;
  };
  const word = () => take(2).readUInt16LE(0);
  const byte = () => take(1)[0];
  assert.equal(take(6).toString(), 'GIF89a');
  const width = word(), height = word(), flags = byte();
  assert.ok(flags & 128);
  assert.equal(byte(), 0); // logical background
  assert.equal(byte(), 0);
  const palette = Array.from({ length: 2 ** ((flags & 7) + 1) }, () => [...take(3)]);
  assert.deepEqual([...take(3)], [0x21, 0xFF, 11]);
  assert.equal(take(11).toString(), 'NETSCAPE2.0');
  assert.deepEqual([...take(5)], [3, 1, 0, 0, 0]);
  const frames = [];
  while (data[cursor] !== 0x3B) {
    assert.deepEqual([...take(4)], [0x21, 0xF9, 4, 0x09]); // disposal 2 and transparency
    const delay = word();
    assert.deepEqual([...take(3)], [0, 0, 0x2C]); // transparent index, terminator, image
    assert.equal(word(), 0);
    assert.equal(word(), 0);
    assert.equal(word(), width);
    assert.equal(word(), height);
    assert.equal(byte(), 0);
    const bits = byte();
    assert.ok(bits >= 2 && bits <= 8);
    const parts = [];
    for (let n = byte(); n; n = byte()) parts.push(take(n));
    const decoded = decompress(Buffer.concat(parts), bits, width * height);
    frames.push({ ...decoded, delay });
  }
  assert.equal(cursor + 1, data.length);
  return { palette, width, height, frames };
}

test('classic browser script and Node produce identical bytes with no dependencies', () => {
  const page = vm.createContext({});
  vm.runInContext(readFileSync(require.resolve('../motion-gif.js'), 'utf8'), page);
  assert.equal(api, globalThis.TintGif);
  const inputs = [rgba(1, 5, 127, 255)];
  const bytes = encode(1, 1, inputs);
  assert.ok(bytes instanceof Uint8Array);
  assert.deepEqual([...page.TintGif.encode(1, 1, inputs)], [...bytes]);
  assert.equal(parse(bytes).frames[0].delay, 10);
});

test('moving colors retain their exact values, timing, transparent gaps and opaque black', () => {
  const frames = [
    rgba(255, 0, 0, 255, 15, 12, 4, 0, 0, 0, 255, 255),
    rgba(55, 27, 8, 0, 255, 255, 0, 255, 0, 0, 0, 255),
    new Uint8ClampedArray(12),
  ];
  const before = frames.map(frame => frame.slice());
  const result = parse(encode(3, 1, frames, 513));
  assert.deepEqual(frames, before);
  assert.deepEqual(result.frames.map(f => f.delay), [513, 513, 513]);
  const rgb = index => index ? result.palette[index] : null;
  assert.deepEqual(result.frames.map(f => f.pixels.map(rgb)), [
    [[255, 0, 0], null, [0, 0, 255]],
    [null, [255, 255, 0], [0, 0, 0]],
    [null, null, null],
  ]);
  const blank = parse(encode(1, 1, [rgba(255, 20, 30, 0)], 65535));
  assert.equal(blank.frames[0].delay, 65535);
  assert.deepEqual(blank.frames[0].pixels, [0]);
});

test('half-transparent tint covers half of a 4 by 4 tile without color fringing', () => {
  const frame = new Uint8ClampedArray(16 * 4);
  for (let i = 0; i < frame.length; i += 4) frame.set([24, 52, 244, 128], i);
  const result = parse(encode(4, 4, [frame, frame]));
  const visible = result.frames[0].pixels.filter(Boolean);
  assert.equal(visible.length, 8);
  for (const index of visible) assert.deepEqual(result.palette[index], [24, 52, 244]);
  assert.deepEqual(result.frames[0].pixels, result.frames[1].pixels);
});

test('255 exact opaque colors survive multiple sub-blocks and LZW dictionary resets', () => {
  const frame = new Uint8ClampedArray(256 * 256 * 4);
  let seed = 31;
  for (let i = 0; i < frame.length / 4; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const n = i < 255 ? i : seed % 255;
    frame.set([n, 255 - n, n ^ 73, 255], 4 * i);
  }
  const { palette, frames } = parse(encode(256, 256, [frame]));
  assert.equal(palette.length, 256);
  assert.ok(frames[0].resets > 1);
  for (let i = 0; i < frames[0].pixels.length; i++) {
    assert.equal(palette[frames[0].pixels[i]][0], frame[i * 4]);
  }
});

test('a large gradient is reduced to a shared palette with bounded average error', () => {
  const frame = new Uint8ClampedArray(128 * 128 * 4);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) frame.set([2 * x, 2 * y, x + y, 255], (128 * y + x) * 4);
  }
  const { palette, frames } = parse(encode(128, 128, [frame]));
  let distance = 0;
  for (const [i, index] of frames[0].pixels.entries()) {
    assert.ok(index > 0 && index < 256);
    for (let k = 0; k < 3; k++) distance += Math.abs(palette[index][k] - frame[i * 4 + k]);
  }
  assert.ok(distance / (128 * 128 * 3) < 10);
});

test('24 full-size sparse motion frames compress well and retain all frame boundaries', () => {
  const frames = Array.from({ length: 24 }, (_, n) => {
    const frame = new Uint8ClampedArray(256 * 256 * 4);
    for (let y = 72; y < 130; y++) {
      for (let x = 8 * n; x < 8 * n + 63; x++) frame.set([0, 251, 173, 255], (y * 256 + x) * 4);
    }
    return frame;
  });
  const bytes = encode(256, 256, frames, 8);
  assert.ok(bytes.length < 32 * 1024);
  const decoded = parse(bytes);
  assert.equal(decoded.frames.length, 24);
  for (const [n, frame] of decoded.frames.entries()) {
    assert.equal(frame.delay, 8);
    assert.equal(frame.pixels[72 * 256 + n * 8], 1);
    assert.equal(frame.pixels[72 * 256 + n * 8 + 63], 0);
  }
});

test('dimensions, frame storage and delay must fit GIF conventions', () => {
  const frame = rgba(1, 2, 3, 4);
  for (const value of [-1, 0, 0.5, 65536, Infinity, NaN, '2']) {
    assert.throws(() => encode(value, 1, [frame]), RangeError);
    assert.throws(() => encode(1, value, [frame]), RangeError);
    assert.throws(() => encode(1, 1, [frame], value), RangeError);
  }
  for (const frames of [null, [], frame, [null], [frame, rgba(1)], [new Uint8Array(4)]]) {
    assert.throws(() => encode(1, 1, frames), TypeError);
  }
});
