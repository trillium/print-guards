// Playwright serialises each function here into the page on its own,
// so none may use anything declared outside its body.

/** @param {{ css: string, mark: string, scrolls: string }} args */
export async function prepare({ css, mark, scrolls }) {
  const pictures = 'img, picture, svg, canvas, video, [role="img"]';
  for (const el of document.body.querySelectorAll('*')) {
    if (!/absolute|fixed/.test(getComputedStyle(el).position)) continue;
    if (el.textContent?.trim() || el.matches(pictures) || el.querySelector(pictures)) continue;
    el.setAttribute(mark, '');
  }
  for (const el of [document.body, ...document.body.querySelectorAll('*')]) {
    const { overflowX, overflowY } = getComputedStyle(el);
    if (/auto|scroll/.test(`${overflowX} ${overflowY}`)) el.setAttribute(scrolls, '');
  }
  // No later rule outranks an `!important` `@page` of the page's own, so theirs are emptied.
  /** @type {[CSSPageRule, string][]} */
  const emptied = [];
  /** @param {CSSStyleSheet | CSSGroupingRule} holder */
  const empty = (holder) => {
    let rules;
    try {
      rules = holder.cssRules;
    } catch {
      // A stylesheet from another origin cannot be read; the override below still outranks
      // all but its `!important` rules.
      return;
    }
    for (const rule of rules) {
      if (rule instanceof CSSPageRule) {
        emptied.push([rule, rule.style.cssText]);
        rule.style.cssText = '';
      } else if (rule instanceof CSSImportRule && rule.styleSheet) empty(rule.styleSheet);
      else if (rule instanceof CSSGroupingRule) empty(rule);
    }
  };
  for (const own of [...document.styleSheets, ...document.adoptedStyleSheets]) empty(own);
  Object.assign(window, { [mark]: emptied });
  // An adopted sheet comes last in the cascade, and a style-src policy does not block it.
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  await document.fonts.ready;
}

/** @param {{ mark: string, scrolls: string }} args */
export function restore({ mark, scrolls }) {
  for (const name of [mark, scrolls]) {
    for (const el of document.querySelectorAll(`[${name}]`)) el.removeAttribute(name);
  }
  document.adoptedStyleSheets = document.adoptedStyleSheets.slice(0, -1);
  const emptied = /** @type {[CSSPageRule, string][]} */ (Reflect.get(window, mark));
  for (const [rule, css] of emptied) rule.style.cssText = css;
  Reflect.deleteProperty(window, mark);
}

/**
 * How far Chrome would have to fit, and the deepest element reaching furthest sideways and down.
 * @param {number} heightAllowed
 */
export function extents(heightAllowed) {
  /** @param {Element} el */
  const pathOf = (el) => {
    const parts = [];
    for (let node = el; node !== document.body; ) {
      const parent = node.parentElement;
      if (!parent) break;
      if (node.id) {
        parts.unshift(`#${CSS.escape(node.id)}`);
        return parts.join(' > ');
      }
      const twins = [...parent.children].filter((child) => child.localName === node.localName);
      const classes = [...node.classList].map((name) => `.${CSS.escape(name)}`).join('');
      const nth = twins.length > 1 ? `:nth-of-type(${twins.indexOf(node) + 1})` : '';
      parts.unshift(node.localName + classes + nth);
      node = parent;
    }
    return ['body', ...parts].join(' > ');
  };
  /**
   * Whether `el` reaches the paper past its ancestors on one axis.
   * @param {Element} el
   * @param {'overflowX' | 'overflowY'} axis
   */
  const shows = (el, axis) => {
    let escaping = false;
    for (let node = el; node !== document.body; ) {
      const { position } = getComputedStyle(node);
      if (position === 'fixed') return false;
      escaping ||= position === 'absolute';
      const parent = node.parentElement;
      if (!parent || parent === document.body) break;
      const style = getComputedStyle(parent);
      // An absolute box is only clipped from its containing block upwards.
      if (style.position !== 'static') escaping = false;
      if (!escaping && style[axis] !== 'visible') return false;
      node = parent;
    }
    return true;
  };
  // A right-to-left page spills past its left edge.
  const rtl = getComputedStyle(document.body).direction === 'rtl';
  let side = { reach: -Infinity, element: 'html' };
  let bottom = { edge: heightAllowed, element: /** @type {string | null} */ (null) };
  const range = document.createRange();
  // Document order visits a parent before its child, so `>=` settles ties on the deepest.
  for (const el of [document.body, ...document.body.querySelectorAll('*')]) {
    const box = el.getBoundingClientRect();
    if (!box.width && !box.height) continue;
    const texts = /** @type {DOMRect[]} */ ([]);
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
      range.selectNodeContents(node);
      texts.push(...range.getClientRects());
    }
    const style = getComputedStyle(el);
    // An element's own box is clipped by its ancestors; its text also by itself.
    const rects = (/** @type {'overflowX' | 'overflowY'} */ axis) =>
      style[axis] === 'visible' || el === document.body ? [box, ...texts] : [box];
    const reach = Math.max(
      ...rects('overflowX').map((rect) =>
        rtl ? -(rect.left + window.scrollX) : rect.right + window.scrollX,
      ),
    );
    if (reach >= side.reach && shows(el, 'overflowX')) side = { reach, element: pathOf(el) };
    const low = Math.max(...rects('overflowY').map((rect) => rect.bottom)) + window.scrollY;
    if (low > heightAllowed + 1 && low >= bottom.edge && shows(el, 'overflowY')) {
      bottom = { edge: low, element: pathOf(el) };
    }
  }
  const scrollWidth = document.scrollingElement?.scrollWidth ?? 0;
  return { scrollWidth, widest: side.element, lowest: bottom.element };
}
