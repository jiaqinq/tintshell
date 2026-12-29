'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../formats.js');
require('../codex-preview.js');
require('../terminal-preview.js');
require('../editor-preview.js');
require('../studio.js');
require('../stickers.js');

const { profiles } = globalThis.TintFormats;
const { cleanParts } = globalThis.TintStudio;
const { normalize, isImage } = globalThis.TintStickers;
const samples = {
  chat: ['写一个问候函数', '函数已写好。', 'hello.ts', '<b>function</b> <em>greet</em>() {}'],
  code: ['切换主题', '已更新强调色。', 'theme.ts', '<b>const</b> tone = <span class="ok">"blue"</span>;'],
  diff: ['处理空值', '已添加默认值。', 'hello.ts   +1 −1',
    '<span class="del">- <b>return</b> name;</span><span class="add">+ <b>return</b> name || "访客";</span>']
};

for (const [scene, data] of Object.entries(samples)) {
  test(scene + ' renders all 38 profiles with a single typed reply followed by a result', () => {
    const sample = Object.freeze(data);
    assert.equal(Object.keys(profiles).length, 38);
    for (const [target, profile] of Object.entries(profiles)) {
      const editor = profile.kind === 'editor';
      const renderer = editor ? TintEditor : target === 'codex' ? TintCodex : TintTerminal;
      const html = renderer.render({ target, title: profile.name, scene, sample });
      assert.equal(html.match(/\bdata-typing\b/g)?.length, 1, target);
      assert.equal(html.match(/\bdata-reveal\b/g)?.length, 1, target);
      assert.ok(html.indexOf('data-typing') < html.indexOf('data-reveal'), target);
      assert.equal(html.match(/data-typing[^>]*>([^<]*)</)?.[1], sample[1], target);
      assert.ok(html.includes(sample[0]), target);
      assert.ok(html.includes(sample[2].split(' ')[0]), target);
      assert.doesNotMatch(html, /undefined|\[object Object\]/, target);
      if (scene === 'diff') {
        assert.ok(html.includes(editor ? 'te-removed' : 'class="del"'), target);
        assert.ok(html.includes(editor ? 'te-added' : 'class="add"'), target);
        assert.ok(html.includes('访客'), target);
      } else {
        assert.ok(html.includes(sample[3]), target);
      }
    }
  });
}

test('preview question, reply and filename remain text outside trusted syntax markup', () => {
  const sample = ['<tag>', 'A & B', '<demo>.ts', '<b>const</b> x = 1;'];
  for (const [target, renderer] of [['codex', TintCodex], ['cursor', TintEditor], ['claude', TintTerminal]]) {
    const html = renderer.render({ scene: 'code', target, title: profiles[target].name, sample });
    for (const value of ['&lt;tag&gt;', 'A &amp; B', '&lt;demo&gt;.ts', sample[3]]) {
      assert.ok(html.includes(value), target);
    }
  }
});

test('part styles round-trip without sharing nested objects or losing zero values', () => {
  const input = {
    frame: { borderWidth: 0, line: 'dashed', borderColor: '#ff0044', shadow: 36, radius: 40, opacity: 100 },
    answer: { font: 'mono', fontSize: 28, weight: 300, spacing: -0.5, padding: 0, color: '#DBAEFF' },
    slider: { fill: '#6655FA', track: '#292942', thumb: '#FEFFFF' },
    'opencode-v1:diff:1.0.12': { background: '#111325' }
  };
  const result = cleanParts(input);
  assert.deepEqual(result, input);
  assert.notEqual(result.frame, input.frame);
  assert.deepEqual(cleanParts(), {});
});

test('parts reject unknown keys, unsupported styles, malformed colors and invalid bounds', () => {
  for (const invalid of [null, [], 1, { unknown: {} }, { frame: null }, { frame: [] }, { 'codex:chat:-1': {} },
    { 'claude:other:1': {} }, { 'pi:code:0.1000': {} }, { 'pi:code:0': { display: 'none' } }]) {
    assert.throws(() => cleanParts(invalid));
  }
  for (const key of ['color', 'background', 'borderColor', 'shadowColor', 'track', 'fill', 'thumb']) {
    for (const value of ['#123', '#11223344', 'not-a-color', 'url(https://example.invalid/)', ['#112233']]) {
      assert.throws(() => cleanParts({ frame: { [key]: value } }));
    }
  }
  for (const style of [{ weight: 901 }, { borderWidth: -1 }, { fontSize: '14' }, { opacity: 9 },
    { padding: Infinity }, { radius: NaN }, { spacing: 6.5 }, { line: 'custom' },
    { line: ['dashed'] }, { font: ['mono'] }, { font: 'toString' }, { font: 'url(https://example.invalid/font)' }]) {
    assert.throws(() => cleanParts({ frame: style }));
  }
  const parts = Object.fromEntries(Array.from({ length: 250 }, (_, i) => ['codex:chat:' + i, {}]));
  assert.deepEqual(cleanParts(parts), parts);
  assert.throws(() => cleanParts({ ...parts, frame: {} }));
});

// Data URLs are checked as serialized strings. The tests do not decode images or fetch URLs.
const pixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
const image = { kind: 'image', value: pixel };
const note = { kind: 'text', value: '夏夜 ✨' };

test('stickers preserve local content, constrain geometry and discard unknown effects and colors', () => {
  const [photo, label] = normalize([
    { ...image, poster: pixel, fx: 'float', behind: true },
    { ...note, x: -2, y: 128, angle: 300, opacity: 1, size: 250, poster: pixel, ink: 'red', fx: 'unknown' }
  ]);
  assert.equal(photo.poster, pixel);
  assert.equal(photo.fx, 'float');
  assert.equal(photo.behind, true);
  assert.deepEqual(label, { ...note, x: 0, y: 100, angle: 180, opacity: 5, size: 200, poster: null,
    behind: false, ink: '#ffffff', fx: 'none' });
  assert.deepEqual(normalize([photo, label]), [photo, label]);
  assert.equal(normalize([{ ...note, ink: ['#112233'] }])[0].ink, '#ffffff');
  assert.equal(normalize([{ ...note, ink: '#112233' }])[0].ink, '#112233');
});

test('sticker data rejects external images and discards external poster references', () => {
  for (const value of ['https://example.invalid/image.png', 'file:///preview.png', 'blob:preview',
    'data:image/svg+xml;base64,PHN2Zy8+', 'data:image/png;base64,', 'data:text/plain;base64,AAAA']) {
    assert.equal(isImage(value), false);
    assert.throws(() => normalize([{ ...image, value }]));
    assert.equal(normalize([{ ...image, poster: value }])[0].poster, null);
  }
  assert.equal(isImage('data:image/png;base64,' + 'A'.repeat(12 * 1024 * 1024)), false);
});

test('sticker input validates text length and the 32-layer limit', () => {
  assert.equal(normalize(Array(32).fill(note)).length, 32);
  assert.equal(normalize([{ ...note, value: 'x'.repeat(100) }])[0].value.length, 100);
  for (const invalid of [null, {}, Array(33).fill(note), [{ ...note, value: ' ' }],
    [{ ...note, value: 'x'.repeat(101) }], [{ ...note, value: 1 }]]) {
    assert.throws(() => normalize(invalid));
  }
});

test('unknown or missing sticker kinds cannot become image layers', () => {
  for (const kind of ['unknown', undefined, null, ['image']]) {
    assert.throws(() => normalize([{ kind, value: pixel }]), 'invalid kind ' + String(kind));
  }
});
