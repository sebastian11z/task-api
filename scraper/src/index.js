import { fileURLToPath } from 'node:url';
import { createLoader } from './fetch.js';
import { extract } from './detail.js';
import { discover } from './catalogue.js';

import { validate } from './schema.js';
import { save } from './storage.js';

const output = fileURLToPath(new URL('../output/', import.meta.url));
const cache = fileURLToPath(new URL('../cache/', import.meta.url));
const stats = { pages_fetched: 0, cache_hits: 0, catalogue_pages: 0, discovered: 0 };
const load = createLoader(cache, stats);
const books = await discover(load, stats);
console.log('catalogue_pages=%d discovered=%d unique_urls=%d',
  stats.catalogue_pages, stats.discovered, books.size);
const records = [];
const errors = [];
for (const [url, source] of books) {
  const raw = extract(await load(url), url, source);
  const result = validate(raw);
  if (result.success) records.push(result.data);
  else errors.push({ record: raw, reason: result.error.issues });
}
await save(output, 'books', records);
await save(output, 'errors', errors);
console.log('valid=%d invalid=%d', records.length, errors.length);
