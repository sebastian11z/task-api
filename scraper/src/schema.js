import { z } from 'zod';
import { origin, cataloguePath, detailPath } from './fetch.js';

const sandboxUrl = path => z.url().refine(value => {
  const url = URL.parse(value);
  return url && url.origin === origin && value === origin + url.pathname && path.test(url.pathname);
}, 'Expected a canonical sandbox URL');

export const bookSchema = z.strictObject({
  title: z.string().trim().min(1),
  product_url: sandboxUrl(detailPath),
  price_text: z.string().regex(/^£\d+\.\d{2}$/),
  price_gbp: z.number().nonnegative(),
  availability_text: z.string().trim().min(1),
  rating_text: z.enum(['One', 'Two', 'Three', 'Four', 'Five']),
  description: z.string().trim().min(1).nullable(),
  source_page: sandboxUrl(cataloguePath),
  fetched_at: z.iso.datetime()
});

export function validate(raw) {
  const match = /^£(\d+\.\d{2})$/.exec(raw.price_text);
  return bookSchema.safeParse({ ...raw, price_gbp: match ? Number(match[1]) : null });
}
