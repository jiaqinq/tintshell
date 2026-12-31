// Offline load and DOM-size smoke budgets for the built designer and gallery.
// Thresholds are deliberately generous so slow CI runners do not cause flakes;
// they catch large regressions while the deterministic byte budgets live in tools/check-budget.cjs.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(require.resolve('playwright-core', {paths: [path.resolve(__dirname, '../.qa'), __dirname]}));

async function measure(browser, {label, file, ready, maxWall, maxNodes, maxHeap}) {
  const page = await browser.newPage({offline: true, locale: 'zh-CN', viewport: {width: 1440, height: 900}, reducedMotion: 'reduce'});
  page.setDefaultTimeout(8000);
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
  const started = Date.now();
  await page.goto(pathToFileURL(path.resolve(__dirname, file)).href);
  await page.locator(ready).first().waitFor();
  const wall = Date.now() - started;
  const metrics = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const memory = performance.memory ? performance.memory.usedJSHeapSize : null;
    return {
      domContentLoaded: Math.round(nav.domContentLoadedEventEnd),
      load: Math.round(nav.loadEventEnd),
      nodes: document.getElementsByTagName('*').length,
      images: document.images.length,
      pendingImages: Array.from(document.images).filter(image => image.getAttribute('src') && !image.complete).length,
      heap: memory
    };
  });
  await page.close();
  assert.deepEqual(errors, [], label + ' raised page errors');
  assert.deepEqual(requests, [], label + ' made HTTP requests while offline');
  assert.ok(wall < maxWall, `${label} became ready in ${wall} ms (budget ${maxWall} ms)`);
  assert.ok(metrics.domContentLoaded < maxWall, `${label} DOMContentLoaded took ${metrics.domContentLoaded} ms`);
  assert.ok(metrics.load < maxWall, `${label} load took ${metrics.load} ms`);
  assert.ok(metrics.nodes > 50 && metrics.nodes < maxNodes, `${label} has ${metrics.nodes} DOM nodes (budget < ${maxNodes})`);
  assert.equal(metrics.pendingImages, 0, label + ' still has incomplete images');
  if (metrics.heap !== null) assert.ok(metrics.heap < maxHeap, `${label} uses ${metrics.heap} bytes of JS heap (budget ${maxHeap})`);
  return {wall, ...metrics};
}

(async () => {
  const browser = await chromium.launch({channel: process.env.TEST_BROWSER || 'chrome', headless: true,
    args: ['--disable-extensions', '--disable-sync', '--disable-background-networking']});
  try {
    const designer = await measure(browser, {label: 'designer', file: '../dist/TintShell.html', ready: '#preview', maxWall: 5000, maxNodes: 3000, maxHeap: 80 * 1024 * 1024});
    const gallery = await measure(browser, {label: 'gallery', file: '../public/gallery.html', ready: '.card', maxWall: 4000, maxNodes: 1500, maxHeap: 60 * 1024 * 1024});
    console.log(`OK: offline load budgets — designer ${designer.wall} ms / ${designer.nodes} nodes, gallery ${gallery.wall} ms / ${gallery.nodes} nodes`);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
