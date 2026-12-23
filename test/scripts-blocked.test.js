import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { checkPrint } from '../src/index.js';
import { doc } from './pages.js';

/** @type {import('playwright').Browser} */
let browser;
before(async () => {
  browser = await chromium.launch();
});
after(() => browser.close());

const hostile = doc('<p>Lantern supper</p><script>document.title = "ran"</script>');

/** The README's own snippet, so what it tells people to do is what is tested. */
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const snippet = /<!-- safe-load -->\s*```js\n([\s\S]*?)```/.exec(readme)?.[1];

// Intent (the ask): untrusted pages are checked with scripts on and script-src 'none'.
test("the README's way of loading a page blocks its scripts and the check still runs", async () => {
  assert.ok(snippet, 'README has no safe-load snippet');
  const AsyncFunction = /** @type {any} */ (async () => {}).constructor;
  const load = new AsyncFunction('page', 'html', snippet);
  const page = await browser.newPage();
  await load(page, hostile);
  const result = await checkPrint(page, { log: null });
  assert.equal(await page.title(), '');
  assert.equal(result.ok, true, result.report);
  await page.close();
});

// Proves the page above would run its script without the policy.
test('the same page runs its script when loaded plainly', async () => {
  const page = await browser.newPage();
  await page.setContent(hostile);
  assert.equal(await page.title(), 'ran');
  await page.close();
});
