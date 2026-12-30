import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLoader, firstPage, origin, userAgent } from '../src/fetch.js';
import { extract } from '../src/detail.js';
import { run } from '../src/run.js';
import { validate } from '../src/schema.js';

const detail = '<article class="product_page"><div class="product_main"><h1> A   Book </h1>' +
  '<p class="price_color">£12.50</p><p class="availability"> In stock </p>' +
  '<p class="star-rating Two"></p></div></article>';
const card = slug => '<article class="product_pod"><h3><a href="' + slug + '/index.html">Book</a></h3></article>';
const slug = 'a-book_10';
const url = origin + '/catalogue/' + slug + '/index.html';
const fetched_at = '2026-01-01T00:00:00.000Z';

async function directory(t) {
  const dir = await mkdtemp(join(tmpdir(), 'flyrank-a9-'));
  t.after(() => rm(dir, { force: true, recursive: true }));
  return dir;
}

test('normalizes a GBP price and keeps its original text', () => {
  const raw = extract({ html: detail, fetched_at }, url, firstPage);
  const result = validate(raw);
  assert.equal(result.data.price_text, '£12.50');
  assert.equal(result.data.price_gbp, 12.5);
  assert.equal(result.data.title, 'A Book');
});

test('a missing description is null and prices outside the product are ignored', () => {
  const raw = extract({ html: '<i class="price_color">£1.00</i>' + detail, fetched_at }, url, firstPage);
  assert.equal(raw.description, null);
  assert.equal(raw.price_text, '£12.50');
});

test('resolves relative links, deduplicates books, quarantines malformed records and reuses cache', async t => {
  const dir = await directory(t);
  const output = join(dir, 'output');
  const requested = [];
  const request = async (address, options) => {
    assert.equal(options.headers['User-Agent'], userAgent);
    assert.equal(options.redirect, 'manual');
    assert.ok(options.signal instanceof AbortSignal);
    requested.push(address);
    const page = /page-(\d)\.html$/.exec(address);
    if (!page) return new Response(address === url ? detail : detail.replace('£12.50', 'unpriced'));
    const number = Number(page[1]);
    return new Response(card(slug) + card('bad-book_1') +
      '<li class="next"><a href="page-' + (number + 1) + '.html">next</a></li>');
  };
  const args = { cache: join(dir, 'cache'), output, request };
  const first = await run(args);
  assert.deepEqual(requested, [firstPage, firstPage.replace('1.', '2.'), firstPage.replace('1.', '3.'),
    url, origin + '/catalogue/bad-book_1/index.html']);
  assert.equal(first.discovered, 6);
  assert.equal(first.unique_urls, 2);
  const good = await readFile(join(output, 'books.json'), 'utf8');
  const [error] = JSON.parse(await readFile(join(output, 'errors.json'), 'utf8'));
  assert.equal(error.record.price_text, 'unpriced');
  assert.ok(error.reason.length);
  assert.equal(JSON.parse(good)[0].source_page, firstPage);
  const rerun = await run({ ...args, demoFailure: true });
  assert.equal(rerun.valid_records, 1);
  assert.equal(rerun.invalid_records, 1);
  assert.equal(rerun.failed_pages, 1);
  assert.equal(rerun.cache_hits, 5);
  assert.equal(requested.length, 5);
  assert.equal(await readFile(join(output, 'books.json'), 'utf8'), good);
});

for (const [label, status, retry] of [
  ['forbidden', 403, false], ['missing', 404, false], ['server error', 503, true], ['timeout', 0, true]
]) {
  test(label + ' gets ' + (retry ? 'one retry' : 'one attempt'), async t => {
    const dir = await directory(t);
    const stats = { pages_fetched: 0, cache_hits: 0, retries: 0, request_attempts: 0 };
    const starts = [];
    const load = createLoader(dir, stats, async () => {
      starts.push(performance.now());
      if (!status) throw new DOMException('Timed out', 'TimeoutError');
      return new Response('', { status });
    });
    await assert.rejects(load(url));
    assert.equal(starts.length, retry ? 2 : 1);
    assert.equal(stats.retries, retry ? 1 : 0);
    if (retry) assert.ok(starts[1] - starts[0] >= 500);
  });
}
