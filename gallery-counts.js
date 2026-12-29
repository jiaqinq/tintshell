(() => {
  'use strict';
  const pattern = /^([a-z0-9]+(?:-[a-z0-9]+)*)--[0-9a-f]{16}\.(?:tint|scene)\.json$/;
  const slugOf = name => typeof name === 'string' && pattern.exec(name)?.[1];
  const validCount = n => Number.isSafeInteger(n) && n >= 0;

  // A palette can have several published revisions. Only the current revision
  // can supply the download link, but older files still count toward its total.
  function summary(assets, entries) {
    const works = new Map();
    for (const {slug, filename} of entries) {
      if (!slug || slugOf(filename) !== slug || works.has(slug)) {
        throw Error('Invalid gallery entry');
      }
      works.set(slug, {filename, count: null, available: false});
    }
    const seen = new Set();
    for (const {name, state, download_count: downloads} of assets) {
      const work = works.get(slugOf(name));
      if (!work) continue;
      if (seen.has(name)) throw Error('Duplicate gallery asset');
      seen.add(name);
      if (state === 'starter') continue;
      if (state !== 'uploaded' || !validCount(downloads)) throw Error('Invalid gallery asset');
      work.count = (work.count ?? 0) + downloads;
      if (!validCount(work.count)) throw Error('Invalid gallery total');
      if (work.filename === name) work.available = true;
    }
    return Object.fromEntries(Array.from(works, ([slug, {count, available}]) => [slug, {count, available}]));
  }

  async function fetchAll(url, fetchImpl, signal) {
    if (!/^https:\/\/api\.github\.com\/repos\/[\w.-]+\/[\w.-]+\/releases\/[1-9]\d*\/assets$/.test(url)) {
      throw Error('Expected a public GitHub release assets endpoint');
    }
    const assets = [], names = new Set();
    // Never follow response-supplied URLs or return partial totals.
    for (let page = 1; page <= 20; page++) {
      const response = await fetchImpl(url + '?per_page=100&page=' + page, {
        cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal
      });
      if (!response.ok || (response.status !== undefined && response.status !== 200)) {
        throw Error('GitHub assets HTTP ' + response.status);
      }
      const rows = await response.json();
      if (!Array.isArray(rows) || rows.length > 100) throw Error('Invalid GitHub assets page');
      for (const row of rows) {
        if (typeof row?.name !== 'string' || !row.name || typeof row.state !== 'string' ||
            !row.state || !validCount(row.download_count)) throw Error('Invalid GitHub asset');
        if (names.has(row.name)) throw Error('Duplicate GitHub asset across pages');
        names.add(row.name);
        assets.push(row);
      }
      const more = /\brel="next"/i.test(response.headers?.get('Link') || '');
      if (rows.length < 100 && !more) return assets;
      if (!rows.length) throw Error('Empty GitHub assets page with next link');
    }
    throw Error('GitHub assets pagination limit reached');
  }

  globalThis.TintCounts = Object.freeze({summary, fetchAll});
  if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.TintCounts;
})();
