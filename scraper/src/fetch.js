import { mkdir, readFile, stat, rename, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

export const origin = 'https://books.toscrape.com';
export const firstPage = origin + '/catalogue/page-1.html';
export const userAgent = 'FlyRankInternship-A9/1.0 (+https://github.com/sebastian11z/task-api)';
export const cataloguePath = /^\/catalogue\/page-([1-3])\.html$/;
export const detailPath = /^\/catalogue\/([a-z0-9_-]+_\d+)\/index\.html$/;

export function createLoader(cacheDir, stats, request = fetch) {
  let lastRequest = -Infinity;

  async function download(url) {
    const wait = 550 - (performance.now() - lastRequest);
    if (wait > 0) await sleep(Math.ceil(wait));
    lastRequest = performance.now();
    stats.request_attempts++;
    const response = await request(url, {
      headers: { 'User-Agent': userAgent }, signal: AbortSignal.timeout(8000), redirect: 'manual'
    });
    if (response.status !== 200) {
      await response.body?.cancel();
      throw Object.assign(new Error('HTTP ' + response.status), { status: response.status });
    }
    return response.text();
  }

  return async function load(url) {
    const target = new URL(url);
    const catalogue = cataloguePath.exec(target.pathname);
    const book = detailPath.exec(target.pathname);
    if (target.origin !== origin || target.username || target.password ||
        target.search || target.hash || (!catalogue && !book)) throw new Error('URL outside assignment scope');
    const name = catalogue ? 'catalogue-page-' + catalogue[1] : book[1];
    const file = join(cacheDir, name + '.html');
    await mkdir(cacheDir, { recursive: true });
    try {
      const html = await readFile(file, 'utf8');
      const { mtime } = await stat(file);
      stats.cache_hits++;
      console.log('CACHE HIT', Buffer.byteLength(html), 'bytes', url);
      return { html, fetched_at: mtime.toISOString() };
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }

    let html;
    try {
      html = await download(url);
    } catch (error) {
      const retryable = error.name === 'TimeoutError' || (error.status >= 500 && error.status <= 599);
      if (!retryable) throw error;
      stats.retries++;
      console.warn('RETRY', url, error.message);
      await sleep(600);
      html = await download(url);
    }
    const temporary = file + '.' + randomUUID() + '.tmp';
    await writeFile(temporary, html);
    await rename(temporary, file);
    stats.pages_fetched++;
    console.log('FETCH 200', Buffer.byteLength(html), 'bytes', url);
    return { html, fetched_at: (await stat(file)).mtime.toISOString() };
  };
}
