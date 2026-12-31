#!/usr/bin/env node
'use strict';
// Deterministic size budgets for the standalone designer and published site.
// Run after `node build.cjs` and `node site.cjs`.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = path.resolve(__dirname, '..');
const KiB = 1024, MiB = 1024 * 1024;
const budgets = {
  'dist/TintShell.html': {raw: 8 * MiB, gzip: 6 * MiB},
  'public/index.html': {raw: 4 * MiB, gzip: 3 * MiB},
  'public/gallery.html': {raw: 512 * KiB},
  'public/catalog.json': {raw: 128 * KiB},
  'public/theme.schema.json': {raw: 16 * KiB},
  scene: 2 * MiB,
  publicTotal: 8 * MiB
};

function checkBudget(base = root) {
  const errors = [], report = [];
  const measure = (label, file, limits) => {
    if (!fs.existsSync(file)) {
      errors.push(label + ' is missing; build the project first');
      return 0;
    }
    const bytes = fs.readFileSync(file);
    const gzip = zlib.gzipSync(bytes, {level: 9}).length;
    report.push(`${label}: ${bytes.length} bytes raw, ${gzip} bytes gzip`);
    if (limits.raw && bytes.length > limits.raw) errors.push(`${label} exceeds raw budget (${bytes.length} > ${limits.raw})`);
    if (limits.gzip && gzip > limits.gzip) errors.push(`${label} exceeds gzip budget (${gzip} > ${limits.gzip})`);
    return bytes.length;
  };
  for (const [label, limits] of Object.entries(budgets)) {
    if (label === 'scene' || label === 'publicTotal') continue;
    measure(label, path.join(base, ...label.split('/')), limits);
  }
  const publicDir = path.join(base, 'public');
  if (fs.existsSync(publicDir)) {
    let total = 0;
    for (const name of fs.readdirSync(publicDir)) {
      const file = path.join(publicDir, name);
      const stat = fs.statSync(file);
      if (!stat.isFile()) continue;
      total += stat.size;
      if (name.endsWith('.scene.json') && stat.size > budgets.scene) errors.push(`${name} exceeds scene budget (${stat.size} > ${budgets.scene})`);
    }
    report.push(`public/: ${total} bytes total`);
    if (total > budgets.publicTotal) errors.push(`public/ exceeds total budget (${total} > ${budgets.publicTotal})`);
  }
  return {errors, report};
}

if (require.main === module) {
  const {errors, report} = checkBudget();
  for (const line of report) console.log(line);
  if (errors.length) {
    for (const error of errors) console.error('FAIL ' + error);
    process.exitCode = 1;
  } else {
    console.log('Size budgets OK');
  }
}
module.exports = {checkBudget, budgets};
