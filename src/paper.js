/** @typedef {import('./types.js').Length} Length */
/** @typedef {import('./types.js').PrintOptions} PrintOptions */

const PX_PER = { px: 1, in: 96, cm: 96 / 2.54, mm: 96 / 25.4 };
const PAPERS = {
  letter: { width: '8.5in', height: '11in' },
  a4: { width: '210mm', height: '297mm' },
};

/** @param {Length} length @param {string} name */
function toPx(length, name) {
  const match = /^([\d.]+)(px|in|cm|mm)?$/.exec(String(length).trim());
  const px = match
    ? Number(match[1]) * PX_PER[/** @type {keyof typeof PX_PER} */ (match[2] ?? 'px')]
    : Number.NaN;
  if (!Number.isFinite(px)) throw new TypeError(`print-guards: ${name} is not a length: ${length}`);
  return px;
}

/**
 * The paper, margins and printable area, all in CSS pixels.
 * @param {PrintOptions} options
 */
export function sheetOf({ paper = 'letter', margin = 0, sheets = 1 }) {
  const size = typeof paper === 'string' ? PAPERS[paper] : paper;
  if (!size) throw new TypeError(`print-guards: unknown paper: ${paper}`);
  if (!Number.isInteger(sheets) || sheets < 1) {
    throw new TypeError(`print-guards: sheets must be a whole number from 1: ${sheets}`);
  }
  const sides = typeof margin === 'object' ? margin : null;
  const side = (/** @type {'top'|'right'|'bottom'|'left'} */ name) =>
    toPx(sides ? (sides[name] ?? 0) : /** @type {Length} */ (margin), `margin ${name}`);
  const margins = {
    top: side('top'),
    right: side('right'),
    bottom: side('bottom'),
    left: side('left'),
  };
  const width = toPx(size.width, 'paper width');
  const height = toPx(size.height, 'paper height');
  const printable = {
    width: Math.round(width - margins.left - margins.right),
    height: Math.round(height - margins.top - margins.bottom),
  };
  if (printable.width < 1 || printable.height < 1) {
    throw new TypeError('print-guards: the margins leave nothing to print on');
  }
  return { width, height, margins, printable, allowed: sheets };
}
