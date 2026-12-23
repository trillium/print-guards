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

/** @param {import('playwright').Page} page @param {string} html */
function load(page, html) {
  const AsyncFunction = /** @type {FunctionConstructor} */ (
    Object.getPrototypeOf(async () => {}).constructor
  );
  return new AsyncFunction('page', 'html', snippet ?? '')(page, html);
}

// Intent (the ask): untrusted pages are checked with scripts on and script-src 'none'.
test("the README's way of loading a page blocks its scripts and the check still runs", async () => {
  assert.ok(snippet, 'README has no safe-load snippet');
  const page = await browser.newPage();
  await load(page, hostile);
  const result = await checkPrint(page, { log: null });
  assert.equal(await page.title(), '');
  assert.equal(result.ok, true, result.report);
  await page.close();
});

// A comment or XML line may come first; a policy put before the doctype would force quirks mode.
test('the policy goes after the doctype even when comments come first', async () => {
  const page = await browser.newPage();
  await load(page, `<?xml version="1.0"?>\n<!-- made by hand -->\n${hostile}`);
  assert.equal(await page.evaluate(() => document.compatMode), 'CSS1Compat');
  assert.equal(await page.title(), '');
  await page.close();
});

// A browser ends these comments at the first `>`, earlier than they look.
test('a script behind a malformed comment does not run', async () => {
  for (const [open, close] of [
    ['<!-->', '-->'],
    ['<!-- --!>', '-->'],
  ]) {
    const page = await browser.newPage();
    await load(page, `${open}<script>document.title = "ran"</script>${close}<p>soup</p>`);
    assert.equal(await page.title(), '', open);
    await page.close();
  }
});

// Proves the page above would run its script without the policy.
test('the same page runs its script when loaded plainly', async () => {
  const page = await browser.newPage();
  await page.setContent(hostile);
  assert.equal(await page.title(), 'ran');
  await page.close();
});
