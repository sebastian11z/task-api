import { load as parse } from 'cheerio';
import { cataloguePath, detailPath, firstPage, origin } from './fetch.js';

function link(href, base, allowed) {
  if (!href) throw new Error('Missing catalogue link');
  const url = new URL(href, base);
  if (url.origin !== origin || url.username || url.password || !allowed.test(url.pathname)) {
    throw new Error('Unexpected catalogue link: ' + href);
  }
  url.search = '';
  url.hash = '';
  return url.href;
}

export async function discover(load, stats, failed) {
  const books = new Map();
  let page = firstPage;
  for (let number = 1; number <= 3; number++) {
    try {
      const { html } = await load(page);
      const $ = parse(html);
      const products = $('article.product_pod');
      if (!products.length) throw new Error('No product cards on ' + page);
      for (const product of products) {
        const href = $(product).find('h3 a').attr('href');
        try {
          const url = link(href, page, detailPath);
          stats.discovered++;
          if (!books.has(url)) books.set(url, page);
        } catch (error) {
          failed(page, error, href || '(missing book link)');
        }
      }
      stats.catalogue_pages++;
      if (number < 3) {
        page = link($('li.next a').attr('href'), page, cataloguePath);
        if (new URL(page).pathname !== '/catalogue/page-' + (number + 1) + '.html') {
          throw new Error('Unexpected next page: ' + page);
        }
      }
    } catch (error) {
      failed(page, error);
      break;
    }
  }
  return books;
}
