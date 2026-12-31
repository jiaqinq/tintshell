#!/usr/bin/env node
'use strict';
// Runs the optional Chrome regression suite sequentially. Build dist/ and public/
// first, and install playwright-core under .qa as described in the README.
const {spawnSync} = require('node:child_process');
const path = require('node:path');

const tests = [
  'browser.cjs',
  'studio-browser.cjs',
  'delivery-browser.cjs',
  'language-browser.cjs',
  'gallery-browser.cjs',
  'media-browser.cjs',
  'profile-browser.cjs',
  'terminal-motion-browser.cjs',
  'live-vsix-browser.cjs',
  'web-skin-browser.cjs',
  'accessibility-browser.cjs',
  'i18n-browser.cjs',
  'keyboard-browser.cjs',
  'performance-browser.cjs',
  'workbench-browser.cjs'
];

const root = path.resolve(__dirname, '..');
const failed = [];
for (const name of tests) {
  console.log('\n=== ' + name + ' ===');
  const result = spawnSync(process.execPath, [path.join(root, 'tests', name)], {cwd: root, stdio: 'inherit', windowsHide: true});
  if (result.error) throw result.error;
  if (result.status !== 0) failed.push(`${name} (exit ${result.status})`);
}
if (failed.length) {
  console.error('\nBrowser test failures:\n- ' + failed.join('\n- '));
  process.exit(1);
}
console.log(`\nBrowser tests OK: ${tests.length} files`);
