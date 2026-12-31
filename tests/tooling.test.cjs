'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { writeRelease, digest } = require('../tools/make-release.cjs');
const { checkScripts, checkVersion } = require('../tools/check-source.cjs');
const { extractSection, notes } = require('../tools/release-notes.cjs');
const { checkBudget } = require('../tools/check-budget.cjs');

test('release preparation writes checksums and refuses conflicting files', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tintshell-release-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const files = { 'demo.bin': Buffer.from('hello'), 'other.txt': Buffer.from('world') };
  const release = writeRelease(files, '1.2.3', dir);
  const expected = digest(files['demo.bin']) + '  demo.bin\n' + digest(files['other.txt']) + '  other.txt\n';
  assert.equal(fs.readFileSync(path.join(dir, 'SHA256SUMS-1.2.3.txt'), 'utf8'), expected);
  assert.equal(release['SHA256SUMS-1.2.3.txt'].toString(), expected);
  assert.deepEqual(fs.readdirSync(dir).sort(), ['SHA256SUMS-1.2.3.txt', 'demo.bin', 'other.txt']);
  assert.throws(() => writeRelease({ ...files, 'demo.bin': Buffer.from('changed') }, '1.2.3', dir), /differs/);
});

test('package metadata, npm scripts, and CLI version agree', () => {
  const errors = [];
  const scripts = checkScripts(['package.json'], errors);
  const version = checkVersion(['package.json'], errors);
  assert.deepEqual(errors, []);
  assert.ok(scripts >= 4);
  assert.match(version, /^\d+\.\d+\.\d+$/);
});

test('release notes come from the matching changelog section with tag-safe links', () => {
  const changelog = [
    '# Changelog',
    '',
    '## [9.9.9] - 2027-01-01 · 标题 / Title',
    '',
    '### Added',
    '',
    '- See [README](README.md) and [site](https://example.invalid/).',
    '',
    '## [9.9.8] - 2026-12-31',
    '',
    '- Earlier change.'
  ].join('\n');
  assert.equal(extractSection(changelog, '9.9.9').subtitle, '标题 / Title');
  const result = notes('9.9.9', changelog);
  assert.equal(result.title, 'TintShell 9.9.9 · 标题 / Title');
  assert.match(result.body, /\[README\]\(https:\/\/github\.com\/jiaqinq\/tintshell\/blob\/v9\.9\.9\/README\.md\)/);
  assert.match(result.body, /\[site\]\(https:\/\/example\.invalid\/\)/);
  assert.match(result.body, /SHA256SUMS-9\.9\.9\.txt/);
  assert.equal(notes('9.9.8', changelog).title, 'TintShell 9.9.8');
  assert.throws(() => notes('9.9.7', changelog), /no section/);
});

test('size budget checker reports missing and oversized outputs', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tintshell-budget-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const missing = checkBudget(dir);
  assert.ok(missing.errors.some(error => /missing/.test(error)));
  fs.mkdirSync(path.join(dir, 'dist'));
  fs.mkdirSync(path.join(dir, 'public'));
  for (const name of ['dist/TintShell.html', 'public/index.html', 'public/gallery.html', 'public/catalog.json', 'public/theme.schema.json']) {
    fs.writeFileSync(path.join(dir, name), 'x');
  }
  fs.writeFileSync(path.join(dir, 'public', 'demo.scene.json'), Buffer.alloc(3 * 1024 * 1024));
  const oversized = checkBudget(dir);
  assert.ok(oversized.errors.some(error => /scene budget/.test(error)));
  assert.ok(oversized.report.some(line => line.startsWith('public/:')));
});
