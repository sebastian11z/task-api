import { createLoader, firstPage, origin } from './fetch.js';
import { discover } from './catalogue.js';
import { extract } from './detail.js';
import { validate } from './schema.js';
import { save } from './storage.js';

export async function run({ cache, output, demoFailure = false, showRaw = false, request = fetch }) {
  const start = performance.now();
  const report = {
    started_at: new Date().toISOString(), catalogue_pages: 0, discovered: 0, unique_urls: 0,
    detail_pages: 0, request_attempts: 0, pages_fetched: 0, cache_hits: 0, retries: 0
  };
  const failures = [];
  const records = [];
  const errors = [];
  function failed(url, error, link) {
    failures.push({ url, reason: error.message, ...(link ? { link } : {}) });
    console.warn('SKIP', url, error.message);
  }

  const load = createLoader(cache, report, request);
  const books = await discover(load, report, failed);
  report.unique_urls = books.size;
  const fixture = origin + '/catalogue/flyrank-missing-fixture_0/index.html';
  if (demoFailure) books.set(fixture, firstPage);
  for (const [url, source] of books) {
    try {
      if (demoFailure && url === fixture) throw new Error('HTTP 404 (local failure fixture)');
      const raw = extract(await load(url), url, source);
      report.detail_pages++;
      if (showRaw && report.detail_pages === 1) console.log(JSON.stringify(raw, null, 2));
      const result = validate(raw);
      if (result.success) records.push(result.data);
      else errors.push({ record: raw, reason: result.error.issues });
    } catch (error) {
      failed(url, error);
    }
  }

  await save(output, 'books', records);
  await save(output, 'errors', errors);
  Object.assign(report, {
    valid_records: records.length, invalid_records: errors.length, failed_pages: failures.length,
    failures, duration_ms: Math.round(performance.now() - start)
  });
  await save(output, 'run-report', report);
  console.log(JSON.stringify(report, null, 2));
  return report;
}
