import { fileURLToPath } from 'node:url';
import { createLoader, firstPage } from './fetch.js';

const cache = fileURLToPath(new URL('../cache/', import.meta.url));
const stats = { pages_fetched: 0, cache_hits: 0 };
const load = createLoader(cache, stats);
await load(firstPage);
