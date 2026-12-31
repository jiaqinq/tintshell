#!/usr/bin/env node
'use strict';
// Zero-dependency static checks run in CI and locally: `node tools/check-source.cjs`.
// Verifies JavaScript syntax, JSON documents, version consistency, npm script
// targets, and local Markdown links. It never contacts the network.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const ignored = new Set(['.git', '.qa', 'dist', 'public', 'node_modules']);

function trackedFiles() {
  try {
    const output = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
      {cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024});
    return [...new Set(output.split('\0').filter(Boolean))];
  } catch {
    const files = [];
    const walk = dir => {
      for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
        if (ignored.has(entry.name)) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else files.push(path.relative(root, full).split(path.sep).join('/'));
      }
    };
    walk(root);
    return files;
  }
}

function read(rel, base = root) {
  return fs.readFileSync(path.join(base, rel), 'utf8');
}

function checkSyntax(files, errors, base = root) {
  let checked = 0;
  for (const rel of files.filter(file => /\.(?:c?js)$/.test(file))) {
    const source = read(rel, base).replace(/^#![^\n]*\n/, '');
    try {
      new vm.Script(source, {filename: rel});
      checked++;
    } catch (error) {
      errors.push(`Syntax error in ${rel}: ${error.message}`);
    }
  }
  return checked;
}

function checkJson(files, errors, base = root) {
  let checked = 0;
  for (const rel of files.filter(file => file.endsWith('.json'))) {
    try {
      JSON.parse(read(rel, base).replace(/^\uFEFF/, ''));
      checked++;
    } catch (error) {
      errors.push(`Invalid JSON in ${rel}: ${error.message}`);
    }
  }
  return checked;
}

function checkVersion(files, errors, base = root) {
  if (!files.includes('package.json')) {
    errors.push('package.json is missing');
    return null;
  }
  const pkg = JSON.parse(read('package.json', base));
  if (typeof pkg.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(pkg.version)) {
    errors.push('package.json version must be a semantic version');
    return pkg.version;
  }
  let cliVersion;
  try {
    const help = execFileSync(process.execPath, [path.join(base, 'cli.cjs'), '--lang', 'en', '--help'], {
      cwd: base, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024, windowsHide: true
    });
    cliVersion = JSON.parse(help).version;
  } catch (error) {
    errors.push(`Could not read CLI version: ${error.message}`);
    return pkg.version;
  }
  if (cliVersion !== pkg.version) {
    errors.push(`Version mismatch: package.json ${pkg.version} vs cli.cjs ${cliVersion}`);
  }
  return pkg.version;
}

function checkScripts(files, errors, base = root) {
  if (!files.includes('package.json')) return 0;
  const pkg = JSON.parse(read('package.json', base));
  let checked = 0;
  for (const [name, command] of Object.entries(pkg.scripts || {})) {
    const match = /^node\s+([^\s]+)/.exec(command);
    if (!match) continue;
    const target = match[1];
    if (target.startsWith('-')) continue;
    if (!fs.existsSync(path.join(base, target))) errors.push(`npm script ${name} points to missing file ${target}`);
    checked++;
  }
  return checked;
}

function markdownWithoutCode(source) {
  return source
    .replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm, '')
    .replace(/`[^`\n]+`/g, '');
}

function checkLinks(files, errors, base = root) {
  let checked = 0;
  for (const rel of files.filter(file => file.endsWith('.md'))) {
    const text = markdownWithoutCode(read(rel, base));
    for (const match of text.matchAll(/!?\[[^\]]*\]\(\s*(<[^>]+>|[^)\s]+)(?:\s+["'][^)]*["'])?\s*\)/g)) {
      let target = match[1].replace(/^<|>$/g, '').trim();
      if (!target || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(target)) continue;
      target = target.split('#')[0].split('?')[0];
      if (!target) continue;
      let decoded;
      try { decoded = decodeURIComponent(target); } catch { decoded = target; }
      const resolved = decoded.startsWith('/') ? path.join(base, decoded) : path.resolve(base, path.dirname(rel), decoded);
      checked++;
      if (!fs.existsSync(resolved)) errors.push(`Broken local link in ${rel}: ${match[1]}`);
    }
  }
  return checked;
}

function main() {
  const files = trackedFiles();
  const errors = [];
  const syntax = checkSyntax(files, errors);
  const json = checkJson(files, errors);
  const version = checkVersion(files, errors);
  const scripts = checkScripts(files, errors);
  const links = checkLinks(files, errors);
  if (errors.length) {
    for (const error of errors) console.error('FAIL ' + error);
    console.error(`${errors.length} static check(s) failed`);
    process.exitCode = 1;
    return;
  }
  console.log(`Static checks OK: ${syntax} scripts, ${json} JSON files, ${scripts} npm scripts, ${links} local links; version ${version}`);
}

if (require.main === module) main();
module.exports = {trackedFiles, checkSyntax, checkJson, checkVersion, checkScripts, checkLinks};
