# The polite scraper

FlyRank W5 · Assignment A9 · JavaScript. This branch contains an AI-generated implementation.

## Target classification

Books to Scrape is a fictional bookstore that its operator explicitly offers for scraping practice. The scope is the first three catalogue pages and the book details linked from those pages. The scraper collects public titles, catalogue URLs, prices, stock text, ratings and descriptions, with source and fetch time. The practice catalogue contains the fields needed for this exercise. [Sandbox description](https://toscrape.com/)

The preflight request to `https://books.toscrape.com/robots.txt` returned HTTP 404: no robots file found. The operator's invitation supplies the basis for this run. I will not reuse this code on another site without checking its rules and terms first.

## Run from a clean checkout

Install Node.js 22.12 or later with npm. Clone the assignment branch with `git clone --branch w5/polite-scraper https://github.com/sebastian11z/task-api.git` and open the cloned `task-api` directory. From the repository root, run this command in Bash, PowerShell 7, or Command Prompt:

```sh
npm --prefix scraper ci && npm --prefix scraper start
```

No credentials or database are needed. Cheerio reads the HTML, Zod validates each book, and Node writes three files under `scraper/output/`.

| File | Contents |
| --- | --- |
| `books.json` | Validated books in discovery order, one per canonical product URL |
| `errors.json` | Rejected raw records with field-level validation reasons |
| `run-report.json` | Start time, elapsed milliseconds, catalogue and detail counts, successful fetches, cache hits, retries and failed pages |

The first run downloads three catalogue pages and 60 book pages. A warm run reads all 63 saved pages. Each run replaces the output. [Sample output with 60 validated books](sample/books.json)

## Book schema

| Field | Stored value |
| --- | --- |
| `title` | Nonempty product title with whitespace normalized |
| `product_url` | Absolute HTTPS book URL, used for deduplication |
| `price_text` | Original GBP price text, such as `£51.77` |
| `price_gbp` | Nonnegative number parsed from that price, such as `51.77` |
| `availability_text` | Nonempty stock text from the product area |
| `rating_text` | One of `One`, `Two`, `Three`, `Four`, or `Five` |
| `description` | Description text or JSON `null` when absent |
| `source_page` | First catalogue page where the book appeared |
| `fetched_at` | UTC timestamp when the detail HTML was saved, preserved on cache hits |

## Politeness and limitations

Requests run sequentially with at least 550 ms between starts, an eight-second timeout, and the user-agent `FlyRankInternship-A9/1.0 (+https://github.com/sebastian11z/task-api)`. Only HTTP 200 enters the cache. A timeout or 5xx gets one retry after a pause. A 403 or 404 is recorded immediately. The scraper follows the catalogue's next link up to page three and restricts requests to this sandbox. The server already includes the book details in its HTML, so running a browser would add cost without supplying additional fields.

**Limitation.** The cache has no automatic expiry. A warm run reproduces the saved snapshot and can miss later catalogue changes. Keep the cache intact to preserve its fetch timestamps.

**Ethics.** Prefer an official API when the publisher provides one. Respect logins, paywalls and blocks. Collect only the fields and pages needed for the stated task.

## Verify the checkpoints

- Run `npm --prefix scraper start -- --show-raw` to print the first eight-field raw record alongside the run summary.
- Run `npm --prefix scraper start -- --demo-failure` to append one made-up detail URL. The demo simulates its 404 locally. In the verified run, all 60 books survived, the report listed one failure, and there were zero network attempts.
- Run `npm --prefix scraper test` for seven offline tests covering extraction, price conversion, duplicate links, malformed records, cache reuse and retry behavior.

The following report came from a clean validation run over the populated cache. The 63 cache hits account for the three catalogues and 60 detail pages.

```json
{
  "started_at": "2026-12-30T10:27:33.391Z",
  "catalogue_pages": 3,
  "discovered": 60,
  "unique_urls": 60,
  "detail_pages": 60,
  "request_attempts": 0,
  "pages_fetched": 0,
  "cache_hits": 63,
  "retries": 0,
  "valid_records": 60,
  "invalid_records": 0,
  "failed_pages": 0,
  "failures": [],
  "duration_ms": 401
}
```
