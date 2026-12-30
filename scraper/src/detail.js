import { load as parse } from 'cheerio';

export function extract({ html, fetched_at }, product_url, source_page) {
  const $ = parse(html);
  const product = $('article.product_page');
  const main = product.find('.product_main');
  const clean = value => value.replace(/\s+/gu, ' ').trim();
  const classes = (main.find('.star-rating').attr('class') || '').split(/\s+/);
  return {
    title: clean(main.find('h1').text()),
    product_url,
    price_text: clean(main.find('.price_color').text()),
    availability_text: clean(main.find('.availability').text()),
    rating_text: classes.find(value => ['One', 'Two', 'Three', 'Four', 'Five'].includes(value)) || '',
    description: clean(product.find('#product_description').next('p').text()) || null,
    source_page,
    fetched_at
  };
}
