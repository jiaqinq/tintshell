'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const { build, bundle } = require('../build.cjs');

function fixture() {
  const files = {
    'index.html': `<!doctype html><html><head>
      <meta charset="utf-8"><link rel="icon" href="data:,">
      <link href="./styles.css" rel='stylesheet'>
      </head><body>薄雾
      <script src="color.js"></script>
      <script src="./exports.js"></script>
      <script src='palette.js'></script>
      <script src="app.js"></script>
      </body></html>`,
    'styles.css': '.test::before { content: "</STYLE> $& $$ $1"; }',
    'color.js': 'globalThis.order = ["color"];',
    'exports.js': 'order.push("exports"); globalThis.marker = "</ScRiPt> $& $$ $1 <!-- <script>";',
    'palette.js': `order.push("palette"); globalThis.urls = [
      'art/dusk.svg', "./art/ink.svg", 'art/sea.svg',
      'art/dune.svg', 'art/hill.svg', 'art/sky.svg'
    ];`,
    'app.js': 'order.push("app"); globalThis.first = urls[0];'
  };
  for (const key of ['dusk', 'ink', 'sea', 'dune', 'hill', 'sky']) {
    files['art/' + key + '.svg'] =
      `<svg xmlns="http://www.w3.org/2000/svg"><title>星空 · ${key} 🌙</title><use href="#a"/></svg>`;
  }
  return files;
}

test('standalone page keeps order, literal text and all six UTF-8 illustrations', () => {
  const files = fixture();
  const html = bundle(file => files[file]);
  assert.ok(html.includes('薄雾'));
  assert.ok(html.includes('<link rel="icon" href="data:,">'));
  assert.doesNotMatch(html, /art\/|<script\s+src|rel=["']stylesheet/);
  assert.equal(html.match(/<\/style>/gi).length, 1);
  assert.ok(html.includes('\\3c /STYLE> $& $$ $1'));
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  assert.equal(scripts.length, 4);
  assert.equal(html.match(/<\/script>/gi).length, 4);
  const context = vm.createContext({});
  for (const [, source] of scripts) vm.runInContext(source, context);
  assert.deepEqual(Array.from(context.order), ['color', 'exports', 'palette', 'app']);
  assert.equal(context.marker, '</ScRiPt> $& $$ $1 <!-- <script>');
  assert.equal(context.first, context.urls[0]);
  const svg = Array.from(context.urls, url => {
    assert.match(url, /^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+=*$/);
    return Buffer.from(url.split(',')[1], 'base64').toString('utf8');
  });
  assert.deepEqual(svg, Object.keys(files).filter(key => key.endsWith('.svg')).map(key => files[key]));
});

test('unexpected resources and missing references fail the build', () => {
  const files = fixture();
  const read = file => files[file];
  files['palette.js'] = "'art/../outside.svg'";
  assert.throws(() => bundle(read), /无效插画路径/);
  files['palette.js'] = 'const images = [];';
  assert.throws(() => bundle(read), /palette\.js/);
  files['palette.js'] = fixture()['palette.js'];
  files['index.html'] = files['index.html'].replace('<script src="app.js"></script>', '');
  assert.throws(() => bundle(read), /缺少资源.*app\.js/);
  files['index.html'] += '<script src="https://example.com/app.js"></script>';
  assert.throws(() => bundle(read), /无法内嵌资源/);
});

test('bundled output is independent of checkout line endings', () => {
  const files = fixture();
  const unix = bundle(name => files[name]);
  const windows = Object.fromEntries(Object.entries(files).map(([name, source]) => [name, source.replace(/\n/g, '\r\n')]));
  assert.equal(bundle(name => windows[name]), unix);
});

test('asset scanning ignores comments and accepts spaced closing tags', () => {
  const files = fixture();
  files['index.html'] = files['index.html'].replace('<script src="app.js"></script>',
    '<!-- <script src="missing.js"></script> -->\n<script src="app.js"></script >');
  const html = bundle(name => files[name]);
  assert.ok(html.includes('<!-- <script src="missing.js"></script> -->'));
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  assert.equal(scripts.length, 4);
  const context = vm.createContext({});
  for (const [, source] of scripts) vm.runInContext(source, context);
  assert.equal(context.first, context.urls[0]);
});

test('build writes a reproducible file and preserves it if an input disappears', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tintshell-build-'));
  const files = fixture();
  const output = path.join(root, 'dist', 'TintShell.html');
  t.after(() => {
    for (const file of [...Object.keys(files).map(name => path.join(root, name)), output]) {
      fs.rmSync(file, { force: true });
    }
    for (const dir of [path.join(root, 'art'), path.join(root, 'dist'), root]) {
      if (fs.existsSync(dir)) fs.rmdirSync(dir);
    }
  });
  fs.mkdirSync(path.join(root, 'art'));
  for (const [name, source] of Object.entries(files)) fs.writeFileSync(path.join(root, name), source);
  assert.equal(build(root), output);
  const expected = bundle(name => files[name]);
  assert.equal(fs.readFileSync(output, 'utf8'), expected);
  build(root);
  assert.equal(fs.readFileSync(output, 'utf8'), expected);
  fs.unlinkSync(path.join(root, 'art', 'dusk.svg'));
  assert.throws(() => build(root), { code: 'ENOENT' });
  assert.equal(fs.readFileSync(output, 'utf8'), expected);
});
