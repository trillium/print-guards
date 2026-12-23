import { checkLayout } from 'layout-guards/playwright';
import { extents, prepare, restore } from './in-page.js';
import { sheetOf } from './paper.js';

/** @typedef {import('./types.js').Problem} Problem */

// Slack for sub-pixel rounding; at 1px layout-guards flags a lone punctuation mark.
const TOLERANCE = 2;
const MARK = 'data-print-guards-decor';
// Paper cannot scroll, so a scrolling box is measured as the clipping box it prints as.
const SCROLLS = 'data-print-guards-scrolls';

/** @param {ReturnType<typeof sheetOf>} sheet */
function pageCss({ width, height, margins: m }) {
  return `@page { size: ${width}px ${height}px !important; margin: ${m.top}px ${m.right}px ${m.bottom}px ${m.left}px !important; }
[${SCROLLS}] { overflow: hidden !important; }`;
}

/** @param {Buffer} pdf */
function sheetsIn(pdf) {
  return [...pdf.toString('latin1').matchAll(/\/Type\s*\/Page\b(?!s)/g)].length;
}

/** @type {typeof import('./types.js').checkPrint} */
export async function checkPrint(page, options = {}) {
  const sheet = sheetOf(options);
  const { printable, allowed } = sheet;
  const viewport = page.viewportSize();
  await page.emulateMedia({ media: 'print' });
  await page.setViewportSize(printable);
  await page.evaluate(prepare, { css: pageCss(sheet), mark: MARK, scrolls: SCROLLS });
  try {
    const cut = await checkLayout(page, {
      checks: ['clippedContent'],
      exclude: `[${MARK}]`,
      tolerance: TOLERANCE,
      // A title cannot be hovered on paper.
      allowEllipsisWithTitle: false,
    });
    const { scrollWidth, widest, lowest } = await page.evaluate(
      extents,
      printable.height * allowed,
    );
    const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true });
    const sheets = sheetsIn(pdf);

    /** @type {Problem[]} */
    const problems = (cut.results.clippedContent ?? []).map((found) => ({
      kind: 'cut',
      element: found.selector,
      by: found.px,
      unit: 'px',
      message: `${found.label} ${found.message}`,
    }));
    const wider = scrollWidth - printable.width;
    if (wider > TOLERANCE) {
      problems.push({
        kind: 'too-wide',
        element: widest,
        by: wider,
        unit: 'px',
        message: `${wider}px wider than the ${printable.width}px between the margins, so Chrome shrinks the whole page`,
      });
    }
    if (sheets > allowed) {
      problems.push({
        kind: 'extra-sheets',
        element: lowest,
        by: sheets - allowed,
        unit: 'sheets',
        message: `prints on ${sheets} sheets, ${allowed} allowed`,
      });
    }
    const report = problems
      .map(
        (p) => `print-guards: ${p.kind} by ${p.by} ${p.unit}: ${p.element ?? 'page'}: ${p.message}`,
      )
      .join('\n');
    const log = options.log === undefined ? console.log : options.log;
    if (report) log?.(report);
    return { ok: problems.length === 0, sheets, problems, report, pdf };
  } finally {
    await page.evaluate(restore, { mark: MARK, scrolls: SCROLLS });
    await page.emulateMedia({ media: null });
    if (viewport) await page.setViewportSize(viewport);
  }
}
