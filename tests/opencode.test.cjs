'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const { contrast } = require('../color.js');
const { presets, keys } = require('../palette.js');
const api = require('../opencode.js');
const { build } = api;

// Contract checks against OpenCode's published field lists. No client,
// network calls, locally installed themes or schema validator are needed.
const hex = /^#[0-9A-F]{6}$/;
const targets = ['opencode', 'opencode-v1'];
function exact(object, list) {
  assert.deepEqual(Object.keys(object).sort(), list.split(' ').sort());
}
function colors(object, list) {
  exact(object, list);
  for (const value of Object.values(object)) assert.match(value, hex);
}

test('OpenCode exports require only the color helper in classic scripts and Node', () => {
  assert.equal(globalThis.OpenCodeExports, api);
  const page = vm.createContext({});
  for (const file of ['../color.js', '../opencode.js']) {
    vm.runInContext(readFileSync(require.resolve(file), 'utf8'), page);
  }
  for (const target of targets) {
    const theme = Object.freeze({ ...presets[0], id: 'tintshell-dusk-c2aaff' });
    const result = build(target, theme);
    assert.equal(page.OpenCodeExports.build(target, theme).content, result.content);
    assert.equal(result.filename, theme.id + '-' + target + '.json');
    assert.equal(result.mime, 'application/json;charset=utf-8');
    assert.deepEqual(result, build(target, theme));
  }
});

test('V2 exports one matching mode, eight base hue scales and three semantic hues', () => {
  for (const p of presets) {
    const doc = JSON.parse(build('opencode', p).content);
    const mode = ['ink', 'grove'].includes(p.id) ? 'light' : 'dark';
    exact(doc, 'base ' + mode);
    exact(doc[mode], 'hue');
    const { hue } = doc[mode];
    exact(hue, 'gray red orange yellow green cyan blue purple accent interactive neutral');
    assert.equal(hue.interactive, '$hue.accent');
    assert.equal(hue.neutral, '$hue.gray');
    for (const scale of Object.values(hue)) {
      if (typeof scale === 'string') {
        assert.match(scale, /^\$hue\.[a-z]+$/);
        assert.equal(typeof hue[scale.slice(5)], 'object');
        continue;
      }
      colors(scale, '100 200 300 400 500 600 700 800 900');
      const levels = Object.values(scale).map(value => contrast(value, '#000000'));
      for (let i = 1; i < levels.length; i++) {
        assert.ok(mode === 'dark' ? levels[i] < levels[i - 1] : levels[i] > levels[i - 1]);
      }
    }
    assert.equal(hue.red[400], p.danger);
    assert.equal(hue.green[400], p.success);
    assert.equal(hue.accent[400], p.accent);
    assert.ok(doc.base.categorical.length > 0);
    for (const name of doc.base.categorical) assert.ok(Object.hasOwn(hue, name));
  }
});

test('V2 base supplies the complete terminal token groups, dialog and search', () => {
  for (const p of presets) {
    const { base } = JSON.parse(build('opencode', p).content);
    exact(base, 'categorical text background border scrollbar diff syntax markdown find @dialog');
    assert.equal(base.text.base, p.text);
    assert.equal(base.text.muted, p.muted);
    assert.equal(base.background.base, p.bg);
    assert.equal(base.background.raised.base, p.surface);
    assert.equal(base['@dialog'].background.base, p.surface);
    colors(base.background.raised, 'base high max');
    colors(base.border, 'base');
    colors(base.scrollbar, 'base');
    for (const group of [base.text, base.background]) {
      exact(group.action, 'primary secondary destructive');
      for (const action of Object.values(group.action)) {
        exact(action, 'base $hovered $focused $pressed $selected $disabled');
        for (const value of Object.values(action)) if (value !== 'transparent') assert.match(value, hex);
      }
      assert.match(group.formfield.base, hex);
      exact(group.feedback, 'error warning success info');
      for (const feedback of Object.values(group.feedback)) assert.match(feedback.base, hex);
    }
    for (const variant of Object.keys(base.text.action)) {
      for (const key of ['$focused', '$pressed', '$selected']) {
        assert.ok(contrast(base.text.action[variant][key], base.background.action[variant][key]) >= 4.5);
      }
    }
    colors(base.find.text, 'current');
    colors(base.find.background, 'match current');
    colors(base.diff.text, 'added removed context hunkHeader');
    colors(base.diff.background, 'added removed context');
    colors(base.diff.highlight, 'added removed');
    colors(base.diff.lineNumber.background, 'added removed');
    assert.match(base.diff.lineNumber.text, hex);
    assert.equal(base.diff.text.added, p.success);
    assert.equal(base.diff.text.removed, p.danger);
    colors(base.syntax, 'comment keyword function variable string number type operator punctuation');
    colors(base.markdown, 'text heading link linkText code blockQuote emphasis strong horizontalRule listItem listEnumeration image imageText codeBlock');
    assert.equal(base.syntax.keyword, p.syntax);
    assert.equal(base.markdown.link, p.accent);
  }
});

test('V1 uses the 51 flat public schema keys and six-digit colors for either terminal mode', () => {
  const fields = [
    'primary secondary accent error warning success info text textMuted selectedListItemText',
    'background backgroundPanel backgroundElement border borderActive borderSubtle',
    'diffAdded diffRemoved diffContext diffHunkHeader diffHighlightAdded diffHighlightRemoved',
    'diffAddedBg diffRemovedBg diffContextBg diffLineNumber diffAddedLineNumberBg diffRemovedLineNumberBg',
    'markdownText markdownHeading markdownLink markdownLinkText markdownCode markdownBlockQuote',
    'markdownEmph markdownStrong markdownHorizontalRule markdownListItem markdownListEnumeration',
    'markdownImage markdownImageText markdownCodeBlock syntaxComment syntaxKeyword syntaxFunction',
    'syntaxVariable syntaxString syntaxNumber syntaxType syntaxOperator syntaxPunctuation',
  ].join(' ');
  for (const p of presets) {
    const result = JSON.parse(build('opencode-v1', p).content);
    exact(result, 'theme');
    colors(result.theme, fields);
    assert.equal(result.theme.background, p.bg);
    assert.equal(result.theme.backgroundPanel, p.surface);
    assert.equal(result.theme.syntaxKeyword, p.syntax);
    assert.equal(result.theme.markdownEmph, p.syntax);
    assert.equal(result.theme.diffAdded, p.success);
    assert.equal(result.theme.diffRemoved, p.danger);
    assert.ok(contrast(result.theme.selectedListItemText, result.theme.primary) >= 4.5);
  }
});

test('no preview metadata enters the theme, even on arbitrary custom input', () => {
  for (const target of targets) {
    const custom = {
      ...presets[1], id: '../other', name: 'CUSTOM_NAME', opacity: 40,
      get wallpaper() { throw new Error('unexpected image access'); },
      get config() { throw new Error('unexpected settings access'); },
    };
    const output = build(target, custom);
    assert.equal(output.filename, 'tintshell-custom-' + target + '.json');
    assert.equal(output.content, build(target, presets[1]).content);
    for (const key of keys) {
      for (const value of [null, '#123', '#zzzzzz', ['#ABCDEF']]) {
        assert.throws(() => build(target, { ...presets[0], [key]: value }), TypeError);
      }
    }
  }
  assert.throws(() => build('other', presets[0]), RangeError);
});
