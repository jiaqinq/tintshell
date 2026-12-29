'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../color.js');
const { presets } = require('../palette.js');
require('../formats.js');
require('../codex-preview.js');
require('../editor-preview.js');
require('../terminal-preview.js');
const { build } = require('../card.js');

// Register the locale after the scripts load to exercise live language changes.
function locale(t) {
  const original = globalThis.TintLang;
  let english = true;
  globalThis.TintLang = { get en() { return english; } };
  t.after(() => {
    if (original === undefined) delete globalThis.TintLang;
    else globalThis.TintLang = original;
  });
  return en => { english = en; };
}

test('all English preview layouts translate their own text without replacing input', t => {
  const setEnglish = locale(t);
  const sample = ['Say hello', 'Edited hello.ts.', 'hello.ts', '<b>return</b> "Hello";'];
  const diffs = '<span class="del">- Hello</span><span class="add">+ Hello, World</span>';
  for (const [target, {kind, name}] of Object.entries(TintFormats.profiles)) {
    const renderer = kind === 'editor' ? TintEditor : target === 'codex' ? TintCodex : TintTerminal;
    for (const scene of ['chat', 'code', 'diff']) {
      const input = scene === 'diff' ? [...sample.slice(0, 3), diffs] : sample;
      const html = renderer.render({target, scene, title: name, sample: input});
      assert.doesNotMatch(html, /\p{Script=Han}|undefined/u, target);
      assert.ok(html.includes(sample[0]) && html.includes(sample[1]), target);
    }
  }
  for (const renderer of [TintCodex, TintEditor, TintTerminal]) {
    const input = {title: '示例', scene: 'chat', target: 'custom', sample: ['项目', '设置 & 主题', ...sample.slice(2)]};
    const html = renderer.render(input);
    assert.match(html, /项目/);
    assert.match(html, /设置 &amp; 主题/);
  }
  const render = () => TintCodex.render({scene: 'chat', sample});
  const baseline = render();
  assert.match(baseline, /New thread/);
  setEnglish(false);
  assert.match(render(), /新建会话/);
  setEnglish(true);
  assert.equal(render(), baseline);
});

test('sharing cards follow the current language and keep user-defined names and colors', t => {
  const setEnglish = locale(t);
  for (const preset of presets) {
    const card = build({...preset, name: 'Tide'});
    assert.doesNotMatch(card.content, /\p{Script=Han}/u);
    for (const role of ['Background', 'Panel', 'Text', 'Muted', 'Accent', 'Syntax', 'Added', 'Removed']) {
      assert.ok(card.content.includes('>' + role + '</text>'), role);
    }
    assert.ok(card.content.includes(['ink', 'grove'].includes(preset.id) ? '>Light<' : '>Dark<'));
    assert.ok(card.content.includes(preset.accent));
  }
  const custom = {...presets[0], name: '主题色板 & <new>'};
  assert.match(build(custom).content, /主题色板 &amp; &lt;new&gt; · TintShell<\/title>/);
  assert.throws(() => build({...custom, name: ''}), /Enter a theme name/);
  assert.throws(() => build({...custom, bg: 'none'}), /Use #RRGGBB for the bg color/);
  setEnglish(false);
  assert.match(build(custom).content, />主题色板<\/text>/);
});
