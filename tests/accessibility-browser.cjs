// Offline accessibility smoke test for the built designer and gallery.
// Checks accessible names, labels, landmarks, headings, dialogs, and duplicate ids.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(require.resolve('playwright-core', {paths: [path.resolve(__dirname, '../.qa'), __dirname]}));
const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js', {paths: [path.resolve(__dirname, '../.qa'), __dirname]}), 'utf8');

function audit() {
  const nameOf = el => {
    const aria = el.getAttribute('aria-label');
    if (aria && aria.trim()) return aria.trim();
    const labelledBy = el.getAttribute('aria-labelledby');
    if (labelledBy) {
      const text = labelledBy.split(/\s+/).map(id => document.getElementById(id)?.textContent || '').join(' ').trim();
      if (text) return text;
    }
    if (el.id) {
      const label = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
      if (label && label.textContent.trim()) return label.textContent.trim();
    }
    const wrap = el.closest('label');
    if (wrap && wrap.textContent.trim()) return wrap.textContent.trim();
    const text = (el.innerText || el.textContent || '').trim();
    if (text) return text;
    const title = el.getAttribute('title');
    if (title && title.trim()) return title.trim();
    if (el.tagName === 'IMG') return el.getAttribute('alt') || '';
    return '';
  };
  const visible = el => {
    const rect = el.getBoundingClientRect(), style = getComputedStyle(el);
    return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none' && !el.closest('[hidden]');
  };
  const controls = [...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button],[tabindex]:not([tabindex="-1"])')].filter(visible);
  const unnamed = controls.filter(el => !nameOf(el) && !(el.tagName === 'INPUT' && ['checkbox', 'radio'].includes(el.type) && el.closest('label')))
    .map(el => ({tag: el.tagName, id: el.id, html: el.outerHTML.slice(0, 140)}));
  const images = [...document.querySelectorAll('img:not([alt])')].map(el => ({src: (el.getAttribute('src') || '').slice(0, 60), cls: el.className}));
  const ids = {};
  for (const el of document.querySelectorAll('[id]')) ids[el.id] = (ids[el.id] || 0) + 1;
  const duplicates = Object.entries(ids).filter(([, count]) => count > 1).map(([id, count]) => id + '×' + count);
  const positiveTabindex = [...document.querySelectorAll('[tabindex]')].filter(el => Number(el.getAttribute('tabindex')) > 0).map(el => el.outerHTML.slice(0, 100));
  const openDialogs = [...document.querySelectorAll('dialog[open]')].map(dialog => ({
    id: dialog.id,
    name: (dialog.getAttribute('aria-label') || (dialog.getAttribute('aria-labelledby') || '').split(/\s+/).map(id => document.getElementById(id)?.textContent || '').join(' ')).trim()
  }));
  const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(visible).map(h => ({level: Number(h.tagName[1]), text: h.textContent.trim()}));
  const h1 = headings.filter(h => h.level === 1).length;
  const skips = headings.filter((h, i) => i > 0 && h.level > headings[i - 1].level + 1).map(h => h.level + ':' + h.text.slice(0, 20));
  return {
    unnamed, images, duplicates, positiveTabindex, openDialogs,
    htmlLang: document.documentElement.lang, title: document.title,
    h1, skips,
    landmarks: {main: document.querySelectorAll('main').length, nav: document.querySelectorAll('nav').length, header: document.querySelectorAll('header').length}
  };
}

async function checkPage(page, label) {
  const result = await page.evaluate(audit);
  assert.equal(result.h1, 1, label + ' should have one visible h1');
  assert.ok(result.htmlLang, label + ' should declare a language');
  assert.ok(result.title.trim(), label + ' should have a title');
  assert.ok(result.landmarks.main >= 1 && result.landmarks.header >= 1, label + ' should have main and header landmarks');
  assert.deepEqual(result.unnamed, [], label + ' has controls without accessible names');
  assert.deepEqual(result.images, [], label + ' has images without alt text');
  assert.deepEqual(result.duplicates, [], label + ' has duplicate ids');
  assert.deepEqual(result.positiveTabindex, [], label + ' has positive tabindex values');
  assert.deepEqual(result.skips, [], label + ' skips heading levels');
  for (const dialog of result.openDialogs) assert.ok(dialog.name, label + ' dialog #' + dialog.id + ' has no accessible name');
  if (!(await page.evaluate(() => typeof window.axe !== 'undefined'))) await page.addScriptTag({content: axeSource});
  const violations = await page.evaluate(async () => {
    const report = await axe.run(document, {
      runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']},
      resultTypes: ['violations']
    });
    return report.violations.map(item => ({id: item.id, impact: item.impact, nodes: item.nodes.map(node => node.target.join(' '))}));
  });
  assert.deepEqual(violations, [], label + ' has axe WCAG A/AA violations');
  return result;
}

async function check(browser) {
  const errors = [];
  const page = await browser.newPage({offline: true, locale: 'zh-CN', viewport: {width: 1440, height: 900}, reducedMotion: 'reduce'});
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) errors.push('Network request ' + request.url()); });
  await page.goto(pathToFileURL(path.resolve(__dirname, '../dist/TintShell.html')).href);
  await checkPage(page, 'designer');
  const steps = [
    ['rename', '#rename'],
    ['export', '#export'],
    ['project files', '#projectOpen'],
    ['use theme', '#useTheme'],
    ['screenshots', '#proofOpen'],
    ['agent chooser', '#allAgents'],
    ['community hall', '#community'],
    ['sources', '#evidence'],
    ['contrast check', '#check'],
    ['pet studio', '#petOpen'],
    ['reaction studio', '#reactionOpen']
  ];
  for (const [label, selector] of steps) {
    await page.click(selector);
    await page.locator('dialog[open]').waitFor();
    const result = await checkPage(page, 'designer / ' + label);
    assert.equal(result.openDialogs.length, 1, label + ' should open one dialog');
    await page.keyboard.press('Escape');
  }
  await page.click('#useTheme');
  await page.locator('#install[open]').waitFor();
  await page.click('#dynamicOpen');
  await page.locator('#dynamicPacks[open]').waitFor();
  await checkPage(page, 'designer / motion packages');
  await page.keyboard.press('Escape');
  await page.click('[data-pane=stickers]');
  await checkPage(page, 'designer / stickers');
  await page.click('[data-pane=parts]');
  await checkPage(page, 'designer / parts');
  await page.close();

  const gallery = await browser.newPage({offline: true, locale: 'zh-CN', viewport: {width: 1440, height: 900}, reducedMotion: 'reduce'});
  gallery.setDefaultTimeout(5000);
  gallery.on('pageerror', error => errors.push(error.message));
  await gallery.goto(pathToFileURL(path.resolve(__dirname, '../public/gallery.html')).href);
  await checkPage(gallery, 'gallery');
  await gallery.locator('.card .art').first().click();
  await gallery.locator('#viewer[open]').waitFor();
  const detail = await checkPage(gallery, 'gallery detail');
  assert.equal(detail.openDialogs.length, 1, 'gallery detail should open the viewer dialog');
  await gallery.close();
  assert.deepEqual(errors, []);
  console.log('OK: accessible names, dialog labels, images, landmarks, headings, ids, and axe WCAG A/AA checks in designer and gallery');
}

(async () => {
  const browser = await chromium.launch({channel: process.env.TEST_BROWSER || 'chrome', headless: true,
    args: ['--disable-extensions', '--disable-sync', '--disable-background-networking']});
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
