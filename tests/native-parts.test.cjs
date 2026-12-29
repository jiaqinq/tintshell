'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const files = ['color','palette','exports','host-exports','editor-exports','terminal-hosts',
  'opencode','cn-agents','more-agents','formats','native-parts'];
for (const name of files) require('../'+name+'.js');
require('../studio.js');
const {build,project} = TintNative;
const {presets} = TintPalette;
const t = Object.freeze({...presets[0],name:'夜色 < & " '});
const terminals = ['windows-terminal','kitty','iterm2','alacritty','ghostty'];
const targets = ['codex','terminal','claude','gemini','pi','opencode','opencode-v1','kimi','qwen',
  'aider','hermes','zed','jetbrains',...terminals];
const a = '#123ABC', b = '#456DEF';
const json = (target,parts) => JSON.parse(build(target,t,parts).content.replace(/^codex-theme-v1:/,''));

test('six presets, 18 formats preserve existing output and reject preview-only styling',()=>{
  const invalid = {body:{background:'url(https://example.invalid)',color:[a],font:'custom'},
    code:{font:'constructor',fontSize:22},keyword:{weight:450},'codex:chat:0':{color:a},
    input:{borderColor:'#fff',radius:3},slider:{track:a},answer:{color:'transparent',shadow:20}};
  for (const theme of presets) for (const target of targets) {
    const plain = {...TintFormats.build(target,theme),used:[]};
    assert.deepEqual(build(target,theme),plain,target);
    assert.deepEqual(build(target,theme,invalid),plain,target);
    const view = project(target,theme,invalid);
    assert.equal(view.theme.opacity,100);
    TintStudio.cleanParts(view.parts);
    assert.deepEqual(view,project(target,theme));
  }
  assert.throws(()=>build('unknown',t));
  assert.throws(()=>build('pi',{...t,text:'red'}));
});
test('classic browser scripts without Node, document, storage or clients',()=>{
  const box={};
  for (const name of files) vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8'),box);
  const edits = {body:{background:a},keyword:{color:b},input:{color:a},added:{background:b}};
  for (const target of targets) {
    assert.equal(box.TintNative.build(target,t,edits).content,build(target,t,edits).content);
    assert.equal(JSON.stringify(box.TintNative.project(target,t,edits)),JSON.stringify(project(target,t,edits)));
  }
});

test('desktop handles shared roles once, CLI independently changes XML scopes',()=>{
  const parts={body:{color:b,font:'serif'},answer:{color:a},code:{font:'mono'},keyword:{color:b},
    added:{color:b,background:a},send:{background:a},ask:{background:b}};
  const desktop=json('codex',parts).theme;
  assert.deepEqual(desktop.fonts,{ui:'Georgia',code:'Consolas'});
  assert.equal(desktop.ink,b);
  assert.equal(desktop.accent,a);
  assert.equal(desktop.semanticColors.diffAdded,b);
  assert.equal(project('codex',t,parts).parts.answer.color,b);
  assert.deepEqual(build('codex',t,parts).used.sort(),['added.color','body.color','body.font','code.font','send.background']);
  const cli=build('terminal',t,parts);
  assert.deepEqual(cli.used.sort(),['added.background','keyword.color']);
  assert.match(cli.content,/keyword, storage, constant.language[^]*?<string>#456DEF<\/string>/);
  assert.match(cli.content,/markup.inserted[^]*?<key>background<\/key>\s*<string>#123ABC<\/string>/);
  assert.equal(project('terminal',t,parts).parts.ask,undefined);
  assert.match(cli.content,/&lt; &amp; &quot;/);
});

test('diff-only backgrounds use the same derived color in file and view, explicit fills win',()=>{
  const extract={claude:o=>o.overrides.diffAdded,gemini:o=>o.background.diff.added,qwen:o=>o.DiffAdded};
  for (const [key,get] of Object.entries(extract)) {
    const parts={added:{color:a}};
    const expected=SkinColor.mix(t.bg,a,key==='claude' ? .18 : .15).toUpperCase();
    assert.equal(get(json(key,parts)),expected);
    assert.deepEqual(project(key,t,parts).parts.added,{background:expected});
    assert.deepEqual(build(key,t,parts).used,['added.color']);
    parts.added.background=b;
    assert.equal(get(json(key,parts)),b);
    assert.deepEqual(build(key,t,parts).used,['added.background']);
  }
});

test('chat, prompt and approval fields follow the respective CLI schemas',()=>{
  const parts={ask:{color:a,background:b},answer:{color:b},permission:{color:a,borderColor:b},
    input:{borderColor:a},block:{color:b},keyword:{color:a},func:{color:b}};
  const c=json('claude',parts).overrides;
  assert.deepEqual([c.promptBorder,c.userMessageBackground,c.permission],[a,b,b]);
  assert.equal(json('gemini',parts).text.response,b);
  const pi=json('pi',parts).colors;
  assert.deepEqual([pi.userMessageText,pi.userMessageBg,pi.toolOutput,pi.syntaxKeyword,pi.thinkingHigh],[a,b,b,a,a]);
  const kimi=json('kimi',parts).colors;
  assert.deepEqual([kimi.roleUser,kimi.borderFocus,kimi.accent],[a,b,a]);
  assert.equal(project('kimi',t,parts).parts.ask.background,undefined);
  assert.equal(json('qwen',parts).Foreground,b);
  const v1=json('opencode-v1',parts).theme,v2=json('opencode',parts).base;
  assert.deepEqual([v1.syntaxKeyword,v1.syntaxFunction,v1.markdownText],[a,b,b]);
  assert.deepEqual([v2.syntax.keyword,v2.syntax.function,v2.markdown.text],[a,b,b]);
});

test('generated YAML changes exact lines, including alias precedence for user input',()=>{
  const parts={input:{color:a,borderColor:b},ask:{color:b},answer:{color:b,borderColor:a},status:{background:a}};
  const aider=build('aider',t,parts),hermes=build('hermes',t,parts);
  assert.deepEqual(aider.used,['input.color','answer.color']);
  assert.match(aider.content,/^user-input-color: "#123ABC"$/m);
  assert.match(aider.content,/^assistant-output-color: "#456DEF"$/m);
  assert.equal(project('aider',t,parts).parts.ask.color,a);
  assert.match(hermes.content,/^  response_border: "#123ABC"$/m);
  assert.match(hermes.content,/^  input_rule: "#456DEF"$/m);
  assert.match(hermes.content,/^  status_bar_bg: "#123ABC"$/m);
  assert.equal(hermes.used.includes('answer.color'),false);
});

test('editor token colors, Zed syntax weights, JetBrains declarations and calls',()=>{
  const parts={keyword:{weight:700,background:b,color:a},code:{background:b,color:a},
    func:{color:b},nav:{background:b},ask:{color:a}};
  const zed=json('zed',parts).themes[0].style;
  assert.deepEqual(zed.syntax.keyword,{color:a,background_color:b,font_weight:700});
  assert.equal(zed['panel.background'],b);
  assert.deepEqual(project('zed',t,parts).parts.keyword,parts.keyword);
  const idea=build('jetbrains',t,parts);
  assert.match(idea.content,/name="TEXT"><value><option name="FOREGROUND" value="123abc"\/><option name="BACKGROUND" value="456def"/);
  assert.equal(idea.content.match(/DEFAULT_FUNCTION_\w+"><value><option name="FOREGROUND" value="456def"/g).length,2);
  assert.equal(idea.used.includes('keyword.weight'),false);
  assert.deepEqual(build('junie',t,parts),idea);
});

test('terminal hosts inherit the original ANSI encoders and ignore conversation-specific styles',()=>{
  const parts={frame:{background:a},added:{color:b},string:{color:a},answer:{color:b},input:{borderColor:a}};
  for (const key of terminals) {
    const out=build(key,t,parts);
    assert.deepEqual(out.used,['frame.background','added.color']);
    assert.equal(out.content,TintFormats.build(key,{...t,bg:a,success:b}).content);
    assert.equal(project(key,t,parts).parts.string.color,b);
    assert.equal(project(key,t,parts).parts.answer,undefined);
  }
});
