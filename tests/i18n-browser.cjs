// Verifies that the English designer and gallery show no untranslated Chinese
// outside the language switch control. Runs offline in a temporary profile.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(require.resolve('playwright-core', {paths: [path.resolve(__dirname, '../.qa'), __dirname]}));

function scan() {
  const leftover = [];
  const ignored = el => el.closest('script,style,#language');
  const visible = el => {
    const rect = el.getBoundingClientRect(), style = getComputedStyle(el);
    return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none' && !el.closest('[hidden]');
  };
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode, parent = node.parentElement;
    const text = node.nodeValue.trim();
    if (!parent || ignored(parent) || !text || !/\p{Script=Han}/u.test(text) || !visible(parent)) continue;
    leftover.push({kind: 'text', value: text.slice(0, 80), tag: parent.tagName, id: parent.id});
  }
  for (const attr of ['title', 'aria-label', 'placeholder', 'alt']) {
    for (const el of document.querySelectorAll('[' + attr + ']')) {
      const value = el.getAttribute(attr);
      if (ignored(el) || !value || !/\p{Script=Han}/u.test(value) || !visible(el)) continue;
      leftover.push({kind: attr, value: value.slice(0, 80), tag: el.tagName, id: el.id});
    }
  }
  return leftover;
}

async function check(browser) {
  const errors = [];
  for (const [label, file] of [['designer', '../dist/TintShell.html'], ['gallery', '../public/gallery.html']]) {
    const page = await browser.newPage({offline: true, locale: 'en-US', viewport: {width: 1440, height: 900}, reducedMotion: 'reduce'});
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve(__dirname, file)).href + '?lang=en');
    await page.waitForTimeout(250);
    assert.equal(await page.locator('html').getAttribute('lang'), 'en', label + ' should start in English');
    const leftover = await page.evaluate(scan);
    assert.deepEqual(leftover, [], label + ' has untranslated Chinese outside the language switch');
    const meta = await page.evaluate(() => ['meta[name="description"]', 'meta[property="og:title"]', 'meta[property="og:description"]', 'meta[name="twitter:title"]', 'meta[name="twitter:description"]']
      .map(selector => document.querySelector(selector)?.getAttribute('content') || ''));
    assert.ok(meta.every(value => value && !/\p{Script=Han}/u.test(value)), label + ' metadata has untranslated Chinese');
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log('OK: English designer and gallery have no untranslated Chinese outside the language switch');
}

(async () => {
  const browser = await chromium.launch({channel: process.env.TEST_BROWSER || 'chrome', headless: true,
    args: ['--disable-extensions', '--disable-sync', '--disable-background-networking']});
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
