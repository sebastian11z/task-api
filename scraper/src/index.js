import { fileURLToPath } from 'node:url';
import { run } from './run.js';

const demoFailure = process.argv.includes('--demo-failure');
const report = await run({
  cache: fileURLToPath(new URL('../cache/', import.meta.url)),
  output: fileURLToPath(new URL('../output/', import.meta.url)),
  demoFailure, showRaw: process.argv.includes('--show-raw')
});
if (report.failed_pages > (demoFailure ? 1 : 0) || report.invalid_records ||
    report.catalogue_pages !== 3 || report.unique_urls !== 60 || report.valid_records !== 60) {
  process.exitCode = 1;
}
