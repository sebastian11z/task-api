import { fileURLToPath } from 'node:url';
import { createLoader } from './fetch.js';
import { extract } from './detail.js';
import { discover } from './catalogue.js';

const cache = fileURLToPath(new URL('../cache/', import.meta.url));
const stats = { pages_fetched: 0, cache_hits: 0, catalogue_pages: 0, discovered: 0 };
const load = createLoader(cache, stats);
const books = await discover(load, stats);
console.log('catalogue_pages=%d discovered=%d unique_urls=%d',
  stats.catalogue_pages, stats.discovered, books.size);
let detailPages = 0;
for (const [url, source] of books) {
  const raw = extract(await load(url), url, source);
  if (detailPages === 0) console.log(JSON.stringify(raw, null, 2));
  detailPages++;
}
console.log('detail_pages=%d', detailPages);
