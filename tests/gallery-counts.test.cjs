'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {summary, fetchAll} = require('../gallery-counts.js');

const url = 'https://api.github.com/repos/example/gallery/releases/123/assets';
const version = slug => ({slug, filename: slug + '--0123456789abcdef.tint.json'});
const night = version('tidal-night');
const old = 'tidal-night--123456789abcdef0.tint.json';
test('each full project counts only its own published files across revisions', () => {
  const item={slug:'sample',filename:'sample--abcdef9876543210.scene.json'};
  const totals=summary([file(item.filename,2),file('sample--abcdef9876543211.scene.json',5),file(old,7)],[item]);
  assert.deepEqual(totals.sample,{count:7,available:true});
});
const file = (name, count = 1) => ({name, state:'uploaded', download_count:count});
const response = rows => ({ok:true, status:200, json:async () => rows});
const page = (n = 0) => Array.from({length:100}, (_,i) => file('test-' + (n*100+i) + '.zip'));

test('counts all published revisions per exact slug and ignores unrelated files', () => {
  const entries = [night, version('tidal'), version('constructor')];
  const rows = [
    file(old, 3), file(night.filename, 6), file(entries[1].filename, 0), file(entries[2].filename, 8),
    file('tidal-night--0123456789ABCDEF.tint.json', 5), file(old + '.zip', 12),
    file('tidal-night--01234.tint.json'), file('other.json'), file('TintShell.html')
  ];
  assert.deepEqual(summary(rows, entries), {
    'tidal-night': {count:9, available:true},
    tidal: {count:0, available:true},
    constructor: {count:8, available:true}
  });
});

test('an unpublished version cannot be offered even if older revisions have counts', () => {
  const pending = {...file(night.filename, 7), state:'starter'};
  const value = rows => summary(rows, [night])[night.slug];
  assert.deepEqual(value([]), {count:null, available:false});
  assert.deepEqual(value([pending]), {count:null, available:false});
  assert.deepEqual(value([file(old, 4), pending]), {count:4, available:false});
  assert.deepEqual(value([file(night.filename, 0)]), {count:0, available:true});
});

test('rejects ambiguous identity, malformed counts and unsafe totals', () => {
  const current = file(night.filename);
  assert.throws(() => summary([], [night, night]));
  assert.throws(() => summary([], [{...night, slug:'tidal'}]));
  assert.throws(() => summary([current, current], [night]));
  assert.throws(() => summary([{...current, state:null}], [night]));
  for (const n of [-1, '9', 0.5, NaN, Infinity, null, Number.MAX_SAFE_INTEGER+1]) {
    assert.throws(() => summary([file(old,n)], [night]));
  }
  assert.throws(() => summary([current, file(old,Number.MAX_SAFE_INTEGER)], [night]));
});

test('fetches all pages with no credentials, referring page, identifiers or search terms', async () => {
  const first = page(), last = [file(night.filename)];
  const signal = new AbortController().signal;
  const calls = [];
  const rows = await fetchAll(url, async (endpoint, options) => {
    calls.push(endpoint);
    assert.deepEqual(options, {
      cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error', signal
    });
    return response(calls.length === 1 ? first : last);
  }, signal);
  assert.deepEqual(calls, [url + '?per_page=100&page=1', url + '?per_page=100&page=2']);
  assert.deepEqual(rows, [...first, ...last]);
});

test('next links trigger another request to the same public endpoint only', async () => {
  const endpoints = [];
  const rows = await fetchAll(url, async endpoint => {
    endpoints.push(endpoint);
    return endpoints.length === 1
      ? {...response([file(old)]), headers:{get:() => '<https://example.invalid/>; rel="next"'}}
      : response([file(night.filename)]);
  });
  assert.equal(rows.length, 2);
  assert.equal(endpoints[1], url + '?per_page=100&page=2');
  for (const bad of [url + '?q=test', url.replace('123','tag'), url.replace('api.github.com','example.invalid')]) {
    await assert.rejects(fetchAll(bad, () => assert.fail('Unexpected fetch')), /endpoint/);
  }
});

test('fails closed on interruption, invalid responses or partial results', async () => {
  for (const bad of [
    {ok:false, status:403}, {...response([]), status:206},
    response(null), response({}), response([null]), response([{}]), response([file(old,-1)]),
    response([...page(), file(old)]), {...response([]), headers:{get:() => 'rel="next"'}},
    {ok:true, json:async () => {throw Error('Bad JSON');}}
  ]) {
    let calls = 0;
    await assert.rejects(fetchAll(url, async () => ++calls === 1 ? response(page()) : bad));
    assert.equal(calls,2);
  }
  await assert.rejects(fetchAll(url, async () => {throw Error('Offline');}), /Offline/);
});

test('does not loop on repeated or endless full pages', async () => {
  let calls = 0;
  await assert.rejects(fetchAll(url, async () => {calls++;return response(page());}), /Duplicate/);
  assert.equal(calls,2);
  await assert.rejects(fetchAll(url, async () => response(page(calls++))), /pagination limit/);
});
