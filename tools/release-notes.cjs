#!/usr/bin/env node
'use strict';
// Builds GitHub Release notes from the matching CHANGELOG.md section.
// Usage: node tools/release-notes.cjs --version 0.13.0 [--out notes.md] [--title-out title.txt]
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

function argument(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : null;
}

function extractSection(text, version) {
  const lines = text.split(/\r?\n/);
  const prefix = '## [' + version + ']';
  const start = lines.findIndex(line => line.startsWith(prefix));
  if (start < 0) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^## \[/.test(lines[i])) { end = i; break; }
  }
  const heading = lines[start];
  const body = lines.slice(start + 1, end).join('\n').trim();
  const subtitle = heading.includes('·') ? heading.split('·').slice(1).join('·').trim() : '';
  return {subtitle, body};
}

function notes(version, changelog = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8')) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Expected a semantic version');
  const section = extractSection(changelog, version);
  if (!section) throw Error('CHANGELOG.md has no section for ' + version);
  const base = 'https://github.com/jiaqinq/tintshell';
  const header = '[设计器 / Designer](https://jiaqinq.github.io/tintshell/) · ' +
    '[社区展厅 / Gallery](https://jiaqinq.github.io/tintshell/gallery.html) · ' +
    '[核对表 / Evidence](' + base + '/blob/v' + version + '/UI-AUDIT.md)';
  // Relative links in the changelog must resolve to the tagged repository on a release page.
  const body = section.body.replace(/\]\((?!https?:|#)([^)]+)\)/g, (_, target) => '](' + base + '/blob/v' + version + '/' + target + ')');
  const downloads = [
    '## 下载 / Downloads',
    '',
    '- `TintShell.html` 离线设计器 / Offline designer',
    '- `TintShell-Dusk-5-targets.zip` Codex、Codex CLI、Cursor、Zed、Pi 配色示例 / Palette files for five targets',
    '- `TintShell-Nova-pet.zip` 宠物示例和 PNG / Pet example and icon',
    '- `tintshell-dsh.zip`, `tintshell-live-chat.vsix`, `TintShell-Web-Skin.zip` 含可执行代码，请先审阅再手动安装。/ Review these executable plugins before manual installation.',
    '- `SHA256SUMS-' + version + '.txt` 文件校验 / Checksums'
  ].join('\n');
  const server = process.env.GITHUB_SERVER_URL || 'https://github.com';
  const repository = process.env.GITHUB_REPOSITORY || 'jiaqinq/tintshell';
  const run = process.env.GITHUB_RUN_ID ? '\n\n[构建与部署 / Build and deployment](' + server + '/' + repository + '/actions/runs/' + process.env.GITHUB_RUN_ID + ')' : '';
  return {
    title: section.subtitle ? 'TintShell ' + version + ' · ' + section.subtitle : 'TintShell ' + version,
    body: [header, '', '## ' + (section.subtitle || 'TintShell ' + version), '', body, '', downloads].join('\n') + run + '\n'
  };
}

function main() {
  const version = argument('--version');
  if (!version) throw Error('Usage: node tools/release-notes.cjs --version <x.y.z> [--out file]');
  const result = notes(version);
  const out = argument('--out');
  if (out) fs.writeFileSync(out, result.body);
  else process.stdout.write(result.body);
  const titleOut = argument('--title-out');
  if (titleOut) fs.writeFileSync(titleOut, result.title + '\n');
  console.log('Release title:', result.title);
}

if (require.main === module) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = {extractSection, notes};
