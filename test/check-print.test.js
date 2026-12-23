import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { checkPrint } from '../src/index.js';
import * as pages from './pages.js';

/** @type {import('playwright').Browser} */
let browser;
before(async () => {
  browser = await chromium.launch();
});
after(() => browser.close());

/** @param {string} html @param {import('../src/types.js').PrintOptions} [options] */
async function check(html, options) {
  const page = await browser.newPage();
  await page.setContent(html);
  const result = await checkPrint(page, { log: null, ...options });
  await page.close();
  return result;
}

/** @param {import('../src/types.js').PrintResult} result */
const found = (result) => result.problems.map(({ kind, element, by }) => ({ kind, element, by }));

// Intent (the ask): clean made-up pages pass.
test('a clean page passes on Letter, A4 and a custom paper', async () => {
  const papers = /** @type {const} */ (['letter', 'a4', { width: '6in', height: '9in' }]);
  for (const paper of papers) {
    const result = await check(pages.clean, { paper, margin: '0.4in' });
    assert.deepEqual(found(result), [], `${JSON.stringify(paper)}: ${result.report}`);
    assert.equal(result.ok, true);
    assert.equal(result.sheets, 1);
  }
});

// Intent (the ask): say which element has words cut off, and by how many pixels.
test('words cut off are reported with the element and pixels', async () => {
  const result = await check(pages.clippedWords);
  assert.equal(result.ok, false);
  const [problem] = result.problems;
  assert.equal(result.problems.length, 1, result.report);
  assert.equal(problem.kind, 'cut');
  assert.equal(problem.element, '#ticket > p:nth-of-type(2)');
  // Two 20px lines in a 30px box lose 10px.
  assert.equal(problem.by, 10);
});

// Intent (the ask): words cut off on paper, where nothing scrolls or hovers.
test('words hidden in a scrolling box are cut off on paper', async () => {
  const result = await check(pages.scrollingBox);
  assert.deepEqual(found(result), [{ kind: 'cut', element: '#log > p:nth-of-type(2)', by: 10 }]);
});

// Intent (the ask): words cut off on paper, where a title cannot be read.
test('words behind an ellipsis are cut off even with a full title', async () => {
  const result = await check(pages.titledEllipsis);
  assert.equal(result.problems[0]?.kind, 'cut', result.report);
  assert.equal(result.problems[0]?.element, '#blurb');
});

test('a scrolling body prints every sheet and cuts nothing', async () => {
  const result = await check(pages.scrollingBody, { sheets: 2 });
  assert.equal(result.sheets, 2);
  assert.deepEqual(found(result), []);
});

// Intent (the ask): name which element runs past the sheets allowed.
test('the element named for extra sheets is one that reaches the paper', async () => {
  const buried = await check(pages.buriedColumn);
  assert.deepEqual(found(buried), [{ kind: 'extra-sheets', element: '#spill', by: 1 }]);
  const wrapped = await check(pages.growingWrapper);
  assert.deepEqual(found(wrapped), [{ kind: 'extra-sheets', element: '#column', by: 1 }]);
  const trailed = await check(pages.emptyBoxAfterColumn);
  assert.deepEqual(found(trailed), [{ kind: 'extra-sheets', element: '#column', by: 1 }]);
  const broken = await check(pages.forcedBreak);
  assert.deepEqual(found(broken), [{ kind: 'extra-sheets', element: null, by: 1 }]);
});

// Intent (the ask): name which element is wider than the paper.
test('a right-to-left page names the element spilling past the left edge', async () => {
  const result = await check(pages.wideRightToLeft);
  assert.deepEqual(found(result), [{ kind: 'too-wide', element: '#menu', by: 84 }]);
});

// Intent (the ask): only absolute boxes with no words and no image are skipped.
test('an absolutely positioned image that is cut off is reported', async () => {
  const result = await check(pages.clippedImage);
  // The image starts at 150px, is 100px wide, and its box ends at 200px.
  assert.deepEqual(found(result), [{ kind: 'cut', element: '#map', by: 50 }]);
});

// Intent (the ask): anything wider than the paper makes Chrome shrink the whole page.
test('a long unbroken address is reported as too wide', async () => {
  const result = await check(pages.longAddress);
  const [problem] = result.problems.filter((p) => p.kind === 'too-wide');
  assert.equal(problem?.element, '#site', result.report);
  // 139 characters at 20px monospace are about 1668px on an 816px sheet.
  assert.ok(problem.by > 700 && problem.by < 1000, String(problem.by));
});

// Intent (the ask): width is measured against the paper width minus the margins.
// The innermost element reaching furthest is named, since wrappers stretch with their content.
const cell = '#prices > tbody > tr > td';

test('width is compared with the paper minus its margins', async () => {
  const letter = await check(pages.wideTable);
  assert.deepEqual(found(letter), [{ kind: 'too-wide', element: cell, by: 900 - 816 }]);
  const margins = await check(pages.wideTable, { margin: { left: 48, right: 48 } });
  assert.deepEqual(found(margins), [{ kind: 'too-wide', element: cell, by: 900 - 720 }]);
});

test('a wide box its parent clips is not reported as too wide', async () => {
  const result = await check(pages.clippedStrip);
  assert.deepEqual(
    result.problems.filter((p) => p.kind === 'too-wide'),
    [],
  );
});

// Intent (the ask): say how many sheets over the allowed number the page runs.
test('sheets past the allowed number are counted', async () => {
  // 2500px of content needs three 1056px sheets.
  const one = await check(pages.tall(2500));
  assert.equal(one.sheets, 3);
  assert.deepEqual(found(one), [{ kind: 'extra-sheets', element: '#column', by: 2 }]);
  const three = await check(pages.tall(2500), { sheets: 3 });
  assert.equal(three.ok, true, three.report);
});

// Intent (the ask): margins are an option, so they decide the printable height.
test("the given margins replace the page's own @page rules", async () => {
  const own = '<style>@page{margin:300px !important}@page :first{margin:400px !important}</style>';
  const fits = await check(pages.tall(1000, own));
  assert.equal(fits.sheets, 1, fits.report);
  const margins = await check(pages.tall(1000, own), { margin: '1in' });
  assert.equal(margins.sheets, 2);
});

// Intent (the ask): print which element, which problem and how much.
test('the report is printed with the problem, element and amount', async () => {
  /** @type {string[]} */
  const lines = [];
  await check(pages.wideTable, { log: (line) => lines.push(line) });
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^print-guards: too-wide by 84 px: #prices > tbody > tr > td: /);
});

// Intent: the check leaves the page as it found it, so a second run gives the same answers.
test('checking twice with different papers leaves no trace of the first', async () => {
  const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
  await page.setContent(pages.tall(1000, '<style>@page { margin: 300px; }</style>'));
  const rules = () => page.evaluate(() => document.styleSheets[1].cssRules[0].cssText);
  const before = await rules();
  const first = await checkPrint(page, { log: null, margin: '1in' });
  const second = await checkPrint(page, { log: null });
  assert.equal(first.sheets, 2);
  assert.equal(second.sheets, 1);
  assert.equal(await rules(), before);
  assert.deepEqual(page.viewportSize(), { width: 500, height: 400 });
  assert.equal(await page.evaluate(() => document.adoptedStyleSheets.length), 0);
  await page.close();
});

test('bad options are refused', async () => {
  await assert.rejects(check(pages.clean, { sheets: 0 }), /sheets/);
  await assert.rejects(check(pages.clean, { margin: '2em' }), /margin/);
  await assert.rejects(check(pages.clean, { margin: '5in' }), /nothing to print on/);
});
