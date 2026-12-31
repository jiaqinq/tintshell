'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { writeRelease, digest } = require('../tools/make-release.cjs');
const { checkScripts, checkVersion } = require('../tools/check-source.cjs');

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
