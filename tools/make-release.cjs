#!/usr/bin/env node
'use strict';
// Reproducible release preparation. Builds the standalone designer and the
// deterministic example packages, then writes SHA256SUMS for the release.
// Usage: node tools/make-release.cjs [--out <dir>] [--pet-zip <file>]
const {execFileSync} = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {build} = require('../build.cjs');

const root = path.resolve(__dirname, '..');

function argument(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : null;
}

function digest(body) {
  return crypto.createHash('sha256').update(body).digest('hex');
}

function run(args, input) {
  return execFileSync(process.execPath, ['cli.cjs', '--lang', 'en', ...args], {
    cwd: root, input, maxBuffer: 15 * 1024 * 1024, windowsHide: true
  });
}

function collect({petZip = null} = {}) {
  build(root);
  const files = {'TintShell.html': fs.readFileSync(path.join(root, 'dist', 'TintShell.html'))};
  for (const [format, slug] of [['dsh', 'orbit-walk'], ['live-vsix', 'aurora-station'], ['web-skin', 'aurora-station']]) {
    const result = JSON.parse(run(['make', format], run(['scene', slug])));
    files[result.filename] = Buffer.from(result.content, 'base64');
  }
  const sample = JSON.parse(run(['make', 'selected', 'codex', 'terminal', 'cursor', 'zed', 'pi'], run(['create', 'dusk'])));
  files['TintShell-Dusk-5-targets.zip'] = Buffer.from(sample.content, 'base64');
  if (petZip) files['TintShell-Nova-pet.zip'] = fs.readFileSync(petZip);
  return files;
}

function writeRelease(files, version, outDir) {
  const release = {...files};
  release['SHA256SUMS-' + version + '.txt'] = Buffer.from(
    Object.entries(files).map(([name, body]) => digest(body) + '  ' + name + '\n').join(''));
  fs.mkdirSync(outDir, {recursive: true});
  for (const [name, body] of Object.entries(release)) {
    const filename = path.join(outDir, name);
    try {
      fs.writeFileSync(filename, body, {flag: 'wx'});
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      if (!fs.readFileSync(filename).equals(body)) throw Error('Existing release file differs: ' + name);
    }
    console.log(name, body.length, digest(body).slice(0, 12));
  }
  return release;
}

function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const outDir = path.resolve(root, argument('--out') || path.join('dist', 'release-' + pkg.version));
  const petZip = argument('--pet-zip') || path.join(root, '.qa', 'nova09.zip');
  const files = collect({petZip: fs.existsSync(petZip) ? petZip : null});
  writeRelease(files, pkg.version, outDir);
  if (!files['TintShell-Nova-pet.zip']) console.log('Note: pet example omitted; pass --pet-zip <file> to include it.');
}

if (require.main === module) main();
module.exports = {collect, writeRelease, digest};
