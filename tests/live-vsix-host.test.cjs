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
require('../live-vsix.js');

const theme = palette.presets[0];
const png = 'data:image/png;base64,AAAA';

function unpack(result) {
  assert.equal(result.filename, 'tintshell-live-chat.vsix');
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

function loadExtension(files, vscode) {
  const sandbox = {exports: {}, require: name => {
    if (name === 'vscode') return vscode;
    if (name === './appearance.json') return JSON.parse(files['extension/appearance.json'].toString());
    if (name === 'node:crypto') return require('node:crypto');
    throw Error('Unexpected require: ' + name);
  }};
  vm.runInNewContext(files['extension/extension.js'].toString(), sandbox, {filename: 'extension.js'});
  return sandbox.exports;
}

function harness({language = 'en', models, quickPick = null} = {}) {
  const posts = [], requests = [], quickPicks = [], listeners = {};
  const disposables = [];
  let panel, receive, onDispose, disposeCallback, command;
  let panelsCreated = 0, revealed = 0;
  const vscode = {
    env: {language},
    ViewColumn: {Active: -1},
    commands: {
      registerCommand(id, handler) {
        assert.equal(id, 'tintshell.openLiveChat');
        command = handler;
        return {dispose() {}};
      }
    },
    window: {
      createWebviewPanel(id, title, column, options) {
        panelsCreated++;
        assert.equal(id, 'tintshell.liveChat');
        assert.equal(options.enableScripts, true);
        assert.equal(options.localResourceRoots.length, 0);
        const webview = {
          html: '',
          postMessage(message) { posts.push(message); return Promise.resolve(true); },
          onDidReceiveMessage(handler) { receive = handler; return {dispose() {}}; }
        };
        panel = {
          webview,
          reveal() { revealed++; },
          onDidDispose(handler) { onDispose = handler; return {dispose() {}}; }
        };
        return panel;
      },
      async showQuickPick(choices, options, token) {
        quickPicks.push({choices, options, token});
        return typeof quickPick === 'function' ? quickPick(choices, options, token) : quickPick;
      }
    },
    lm: models === undefined ? undefined : {selectChatModels: async () => models},
    CancellationTokenSource: class {
      constructor() { this.token = {isCancellationRequested: false}; }
      cancel() { this.token.isCancellationRequested = true; }
      dispose() { this.disposed = true; }
    },
    LanguageModelChatMessage: {User(text) { return {role: 'user', text}; }}
  };
  return {
    vscode, posts, requests, quickPicks, disposables, get command() { return command; },
    get panel() { return panel; }, get receive() { return receive; },
    get onDispose() { return onDispose; }, get panelsCreated() { return panelsCreated; },
    get revealed() { return revealed; },
    dispose() { onDispose?.(); }
  };
}

function model(id, name, chunks = ['Hello', ' world'], fail = null) {
  return {
    vendor: 'copilot', id, name,
    async sendRequest(messages, options, token) {
      this.calls = (this.calls || 0) + 1;
      this.last = {messages, options, token};
      if (fail) throw fail;
      return {text: (async function* () { for (const chunk of chunks) yield chunk; })()};
    }
  };
}

const wait = () => new Promise(resolve => setTimeout(resolve, 0));
const plain = value => JSON.parse(JSON.stringify(value));

test('Live Chat packages a data-only appearance and rejects invalid project media', () => {
  const original = palette.art.dusk;
  palette.art.dusk = 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=';
  try {
    const paletteDoc = {format: 'tintshell-scene-v1', theme, shown: true, motion: true};
    const plain = unpack(TintLiveVSIX.build(paletteDoc));
    assert.ok(plain['extension/package.json']);
    assert.ok(plain['extension/extension.js']);
    assert.equal(JSON.parse(plain['extension/package.json']).main, './extension.js');
    const appearance = JSON.parse(plain['extension/appearance.json']);
    assert.equal(appearance.theme.id, theme.id);
    assert.match(appearance.wall, /^data:image\/svg\+xml;base64,/);
    assert.equal(appearance.motion, true);
    assert.ok(!plain['extension/extension.js'].toString().includes('PHN2Zz48L3N2Zz4='));
    const other = unpack(TintLiveVSIX.build({...paletteDoc, motion: false, wall: png, wallPoster: png}));
    assert.deepEqual(other['extension/extension.js'], plain['extension/extension.js']);
  } finally {
    palette.art.dusk = original;
  }

  const scene = {
    format: 'tintshell-scene-v1', theme, shown: true, motion: false, wall: png, wallPoster: png,
    parts: {input: {radius: 12, color: '#112233'}},
    bindings: {'codex:chat:input': 'input'},
    stickers: [
      {kind: 'text', value: 'Hi', x: 20, y: 20, angle: 0, opacity: 100, size: 8, behind: false, fx: 'none', ink: '#ffffff'},
      {kind: 'image', value: png, cover: true, x: 0, y: 0, angle: 0, opacity: 100, size: 10, behind: true, fx: 'none', ink: '#ffffff'}
    ]
  };
  const full = unpack(TintLiveVSIX.build(scene));
  const fullAppearance = JSON.parse(full['extension/appearance.json']);
  assert.equal(fullAppearance.wall, png);
  assert.equal(fullAppearance.wallPoster, png);
  assert.deepEqual(fullAppearance.parts.input, {radius: 12, color: '#112233'});
  assert.equal(fullAppearance.stickers.length, 2);
  assert.throws(() => TintLiveVSIX.build({...scene, parts: {unknownRole: {radius: 5}}}), /组件/);

  const hidden = JSON.parse(unpack(TintLiveVSIX.build({...scene, shown: false}))['extension/appearance.json']);
  assert.equal(hidden.wall, null);
  assert.equal(hidden.stickers.some(item => item.cover), false);
  assert.throws(() => TintLiveVSIX.build({...scene, wall: 'https://example.invalid/a.png'}), /Invalid full project|请提供有效/);
  assert.throws(() => TintLiveVSIX.build({...scene, wall: png, wallPoster: 'data:image/svg+xml;base64,AAAA'}), /Invalid full project|请提供有效/);
  assert.throws(() => TintLiveVSIX.build({format: 'tintshell-v1', theme}), /Invalid full project|请提供有效/);
});

test('Live Chat host registers the command and sends the packaged appearance to the webview', async () => {
  const files = unpack(TintLiveVSIX.build({format: 'tintshell-scene-v1', theme, shown: true, motion: false}));
  const h = harness({language: 'en'});
  const {activate} = loadExtension(files, h.vscode);
  const context = {subscriptions: []};
  activate(context);
  assert.equal(typeof h.command, 'function');
  assert.equal(context.subscriptions.length, 1);
  h.command();
  assert.equal(h.panelsCreated, 1);
  const html = h.panel.webview.html;
  const nonce = html.match(/script-src 'nonce-([^']+)'/)[1];
  assert.ok(nonce.length >= 16);
  assert.ok(html.includes('<style nonce="' + nonce + '">'));
  assert.ok(html.includes('<script nonce="' + nonce + '">'));
  assert.match(html, /default-src 'none'/);
  assert.match(html, /connect-src 'none'/);
  assert.match(html, /localResourceRoots|acquireVsCodeApi/);

  await h.receive({type: 'send', text: 'too early', model: ''});
  assert.deepEqual(plain(h.posts), []);
  await h.receive({type: 'ready'});
  assert.equal(h.posts.length, 1);
  assert.equal(h.posts[0].type, 'init');
  assert.equal(h.posts[0].zh, false);
  assert.deepEqual(plain(h.posts[0].appearance), JSON.parse(files['extension/appearance.json'].toString()));
  await h.receive({type: 'ready'});
  assert.equal(h.posts.length, 1);
  h.command();
  assert.equal(h.panelsCreated, 1);
  assert.equal(h.revealed, 1);
});

test('Live Chat host streams replies, validates messages, and maps errors without leaking details', async () => {
  const files = unpack(TintLiveVSIX.build({format: 'tintshell-scene-v1', theme, shown: true, motion: false}));
  const first = model('m1', 'Model One', ['Hi', ' there']);
  const h = harness({language: 'en', models: [first]});
  const {activate} = loadExtension(files, h.vscode);
  activate({subscriptions: []});
  h.command();
  await h.receive({type: 'ready'});
  h.posts.length = 0;
  for (const bad of [
    null, {}, {type: 'send'}, {type: 'send', text: '', model: ''}, {type: 'send', text: '   ', model: ''},
    {type: 'send', text: 'x'.repeat(32001), model: ''}, {type: 'send', text: 'ok', model: 'x'.repeat(513)},
    {type: 'send', text: 'ok', model: 42}
  ]) await h.receive(bad);
  assert.deepEqual(plain(h.posts), []);
  assert.equal(first.calls, undefined);

  await h.receive({type: 'send', text: 'Hello model', model: 'm1'});
  assert.equal(first.calls, 1);
  assert.deepEqual(plain(first.last.messages), [{role: 'user', text: 'Hello model'}]);
  assert.deepEqual(plain(first.last.options), {});
  assert.ok(first.last.token);
  assert.deepEqual(h.posts.map(message => message.type), ['models', 'sending', 'delta', 'delta', 'done']);
  assert.deepEqual(plain(h.posts[0].items), [{id: 'm1', name: 'Model One'}]);
  assert.deepEqual(plain(h.posts[1]), {type: 'sending', model: 'm1', name: 'Model One'});
  assert.deepEqual(plain(h.posts.slice(2, 4)), [{type: 'delta', text: 'Hi'}, {type: 'delta', text: ' there'}]);
  assert.deepEqual(plain(h.posts.at(-1)), {type: 'done', reason: ''});
  assert.equal(h.quickPicks.length, 0);

  // Quick pick is used for an unknown model; cancelling reports "cancelled".
  h.posts.length = 0;
  h.quickPicks.length = 0;
  const second = model('m2', 'Model Two', ['picked']);
  h.vscode.lm.selectChatModels = async () => [second];
  await h.receive({type: 'send', text: 'pick', model: 'missing'});
  assert.equal(h.quickPicks.length, 1);
  assert.equal(h.quickPicks[0].choices.length, 1);
  assert.deepEqual(plain(h.posts.at(-1)), {type: 'done', reason: 'cancelled'});
  assert.equal(second.calls, undefined);

  // A picked model is used and the response is streamed.
  h.posts.length = 0;
  const quick = model('m3', 'Model Three', ['ok']);
  h.vscode.lm.selectChatModels = async () => [quick];
  const h2 = harness({language: 'en', models: [quick], quickPick: choices => choices[0]});
  loadExtension(files, h2.vscode).activate({subscriptions: []});
  h2.command();
  await h2.receive({type: 'ready'});
  h2.posts.length = 0;
  await h2.receive({type: 'send', text: 'use pick', model: 'unknown'});
  assert.equal(quick.calls, 1);
  assert.equal(h2.quickPicks.length, 1);
  assert.deepEqual(plain(h2.posts.at(-1)), {type: 'done', reason: ''});

  // Error codes become fixed reason keys; provider messages are never forwarded.
  for (const [code, reason] of [['NoPermissions', 'denied'], ['Blocked', 'blocked'], ['NotFound', 'missing'], ['Other', 'failed']]) {
    const failing = model('bad', 'Bad', [], {code, message: 'secret provider details'});
    const hh = harness({language: 'en', models: [failing]});
    loadExtension(files, hh.vscode).activate({subscriptions: []});
    hh.command();
    await hh.receive({type: 'ready'});
    hh.posts.length = 0;
    await hh.receive({type: 'send', text: 'fail', model: 'bad'});
    assert.deepEqual(plain(hh.posts.at(-1)), {type: 'done', reason});
    assert.equal(JSON.stringify(hh.posts).includes('secret provider details'), false);
  }

  // Missing or empty model lists report "missing"; empty streams report "empty".
  const missing = harness({language: 'en', models: []});
  loadExtension(files, missing.vscode).activate({subscriptions: []});
  missing.command();
  await missing.receive({type: 'ready'});
  await missing.receive({type: 'send', text: 'x', model: ''});
  assert.deepEqual(plain(missing.posts.at(-1)), {type: 'done', reason: 'missing'});
  const noLm = harness({language: 'en'});
  loadExtension(files, noLm.vscode).activate({subscriptions: []});
  noLm.command();
  await noLm.receive({type: 'ready'});
  await noLm.receive({type: 'send', text: 'x', model: ''});
  assert.deepEqual(plain(noLm.posts.at(-1)), {type: 'done', reason: 'missing'});
  const empty = model('e', 'Empty', []);
  const h3 = harness({language: 'en', models: [empty]});
  loadExtension(files, h3.vscode).activate({subscriptions: []});
  h3.command();
  await h3.receive({type: 'ready'});
  await h3.receive({type: 'send', text: 'x', model: 'e'});
  assert.deepEqual(plain(h3.posts.at(-1)), {type: 'done', reason: 'empty'});
});

test('Live Chat host cancels active requests, blocks concurrent sends, and cleans up on dispose', async () => {
  const files = unpack(TintLiveVSIX.build({format: 'tintshell-scene-v1', theme, shown: true, motion: false}));
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const slow = {
    vendor: 'copilot', id: 'slow', name: 'Slow',
    async sendRequest(messages, options, token) {
      this.calls = (this.calls || 0) + 1;
      this.token = token;
      return {text: (async function* () {
        yield 'first';
        await gate;
        if (!token.isCancellationRequested) yield 'second';
      })()};
    }
  };
  const h = harness({language: 'zh-CN', models: [slow]});
  const {activate} = loadExtension(files, h.vscode);
  activate({subscriptions: []});
  h.command();
  await h.receive({type: 'ready'});
  assert.equal(h.posts[0].zh, true);
  h.posts.length = 0;
  const sending = h.receive({type: 'send', text: 'long', model: 'slow'});
  await wait();
  assert.equal(slow.token.isCancellationRequested, false);
  await h.receive({type: 'send', text: 'concurrent', model: 'slow'});
  assert.equal(slow.calls, 1);
  await h.receive({type: 'stop'});
  assert.equal(slow.token.isCancellationRequested, true);
  release();
  await sending;
  assert.deepEqual(plain(h.posts.at(-1)), {type: 'done', reason: 'cancelled'});

  // Disposing the panel cancels and ignores later messages; reopening creates a fresh panel.
  const h2 = harness({language: 'en', models: [model('m', 'M', ['a'])]});
  loadExtension(files, h2.vscode).activate({subscriptions: []});
  h2.command();
  await h2.receive({type: 'ready'});
  h2.dispose();
  h2.posts.length = 0;
  await h2.receive({type: 'send', text: 'ignored', model: 'm'});
  assert.deepEqual(plain(h2.posts), []);
  h2.command();
  assert.equal(h2.panelsCreated, 2);
  await h2.receive({type: 'ready'});
  assert.equal(h2.posts.length, 1);
  assert.equal(h2.posts[0].type, 'init');
});
