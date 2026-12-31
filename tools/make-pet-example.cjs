#!/usr/bin/env node
'use strict';
// Generates the optional Nova pet example ZIP from the built standalone designer.
// Uses local Chrome in an offline temporary profile; it never inspects installed agents.
// Usage: node tools/make-pet-example.cjs [output.zip]
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(require.resolve('playwright-core', {
  paths: [path.join(__dirname, '..', '.qa'), __dirname]
}));

async function main() {
  const html = path.join(__dirname, '..', 'dist', 'TintShell.html');
  if (!fs.existsSync(html)) throw Error('Build dist/TintShell.html first.');
  const output = process.argv[2] || path.join(__dirname, '..', '.qa', 'nova09.zip');
  const browser = await chromium.launch({channel: process.env.TEST_BROWSER || 'chrome', headless: true,
    args: ['--disable-extensions', '--disable-sync', '--disable-background-networking']});
  try {
    const page = await browser.newPage({offline: true, locale: 'en-US', viewport: {width: 1200, height: 800}, acceptDownloads: true});
    await page.goto(pathToFileURL(html).href);
    await page.click('#petOpen');
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#petZip')]);
    const zip = fs.readFileSync(await download.path());
    for (const part of ['Nova', 'spritesheet.webp', 'icon.png', 'pet.json']) {
      if (!zip.includes(part)) throw Error('Unexpected pet example contents: missing ' + part);
    }
    fs.mkdirSync(path.dirname(output), {recursive: true});
    fs.writeFileSync(output, zip);
    console.log('Pet example written:', output, zip.length);
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
