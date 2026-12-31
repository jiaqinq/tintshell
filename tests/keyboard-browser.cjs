// Offline keyboard and focus regression test for the built designer and gallery.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(require.resolve('playwright-core', {paths: [path.resolve(__dirname, '../.qa'), __dirname]}));

async function check(browser) {
  const errors = [];
  const page = await browser.newPage({offline: true, locale: 'zh-CN', viewport: {width: 1440, height: 900}, reducedMotion: 'reduce'});
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) errors.push('Network request ' + request.url()); });
  await page.goto(pathToFileURL(path.resolve(__dirname, '../dist/TintShell.html')).href);
  const active = () => page.evaluate(() => ({tag: document.activeElement.tagName, id: document.activeElement.id}));

  // A modal dialog focuses its first input and restores focus to its trigger on Escape.
  await page.click('#rename');
  await page.locator('#naming[open]').waitFor();
  assert.deepEqual(await active(), {tag: 'INPUT', id: 'nameInput'});
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('naming').open);
  assert.equal(await page.locator('#naming').evaluate(dialog => dialog.open), false);
  assert.deepEqual(await active(), {tag: 'BUTTON', id: 'rename'});

  // Ctrl+S opens the save dialog; Escape closes it.
  await page.locator('body').click({position: {x: 5, y: 5}});
  await page.keyboard.press('Control+s');
  await page.locator('#naming[open]').waitFor();
  assert.equal(await page.locator('#naming').evaluate(dialog => dialog.open), true);
  assert.equal(await page.locator('#renameTitle').textContent(), '保存到我的主题');
  assert.deepEqual(await active(), {tag: 'INPUT', id: 'nameInput'});
  await page.keyboard.press('Escape');

  // Enter submits the naming form; Ctrl+Z / Ctrl+Shift+Z undo and redo outside inputs.
  const original = await page.locator('#name').innerText();
  await page.click('#rename');
  await page.fill('#nameInput', 'Keyboard Test');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#name').innerText(), 'Keyboard Test');
  await page.locator('body').click({position: {x: 5, y: 5}});
  await page.keyboard.press('Control+z');
  assert.equal(await page.locator('#name').innerText(), original);
  await page.keyboard.press('Control+Shift+z');
  assert.equal(await page.locator('#name').innerText(), 'Keyboard Test');

  // Expanded preview makes the rest of the page inert; Escape restores it.
  await page.click('#expand');
  assert.deepEqual(await page.evaluate(() => ({
    full: document.body.classList.contains('full'),
    header: document.querySelector('header').inert,
    aside: document.querySelector('aside').inert,
    label: document.getElementById('expand').getAttribute('aria-label')
  })), {full: true, header: true, aside: true, label: '退出放大 (Esc)'});
  await page.keyboard.press('Escape');
  assert.deepEqual(await page.evaluate(() => ({
    full: document.body.classList.contains('full'),
    header: document.querySelector('header').inert,
    aside: document.querySelector('aside').inert
  })), {full: false, header: false, aside: false});

  // Keyboard focus stays inside an open modal dialog.
  await page.click('#export');
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => Boolean(document.activeElement.closest('dialog[open]'))), true, 'focus left the export dialog');
  }
  await page.keyboard.press('Escape');
  await page.close();

  // Gallery: "/" focuses search, and Escape closes the detail viewer.
  const gallery = await browser.newPage({offline: true, locale: 'zh-CN', viewport: {width: 1440, height: 900}});
  gallery.setDefaultTimeout(5000);
  gallery.on('pageerror', error => errors.push(error.message));
  await gallery.goto(pathToFileURL(path.resolve(__dirname, '../public/gallery.html')).href);
  await gallery.locator('body').click({position: {x: 5, y: 5}});
  await gallery.keyboard.press('/');
  assert.equal(await gallery.evaluate(() => document.activeElement.id), 'search');
  await gallery.locator('.card .art').first().click();
  await gallery.locator('#viewer[open]').waitFor();
  assert.equal(await gallery.locator('#viewer').evaluate(dialog => dialog.open), true);
  await gallery.keyboard.press('Escape');
  await gallery.waitForFunction(() => !document.getElementById('viewer').open);
  assert.equal(await gallery.locator('#viewer').evaluate(dialog => dialog.open), false);
  await gallery.close();

  assert.deepEqual(errors, []);
  console.log('OK: dialog focus and restoration, Ctrl+S/Z shortcuts, expanded-preview inert state, focus trap, and gallery shortcuts');
}

(async () => {
  const browser = await chromium.launch({channel: process.env.TEST_BROWSER || 'chrome', headless: true,
    args: ['--disable-extensions', '--disable-sync', '--disable-background-networking']});
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
