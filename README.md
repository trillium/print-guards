# print-guards

Before an HTML page is printed, `checkPrint` answers three questions about it:

1. **Are words cut off?** By [layout-guards](https://github.com/stavares843/layout-guards), pinned to 0.1.2.
2. **Is anything wider than the paper?** Chrome then shrinks the whole page to fit.
3. **Does it need more sheets than allowed?** Counted in the PDF Chrome makes.

Each problem names the element and how many pixels or sheets.

## Install

No npm account or build step: install a tagged version from GitHub.

```sh
npm install github:trillium/print-guards#v0.1.0
pnpm add github:trillium/print-guards#v0.1.0
bun add github:trillium/print-guards#v0.1.0
```

Playwright is a peer dependency (`playwright-core`, which `playwright` and `@playwright/test`
include). The page must be a Chromium page, since Playwright makes PDFs only there.

## Use

```js
import { chromium } from 'playwright';
import { checkPrint } from 'print-guards';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('https://example.org/menu');
const result = await checkPrint(page, { paper: 'letter', margin: '0.4in', sheets: 1 });
await browser.close();
if (!result.ok) process.exit(1);
```

A problem is printed as one line:

```text
print-guards: too-wide by 84 px: #prices > tbody > tr > td: 84px wider than the 816px between the margins, so Chrome shrinks the whole page
```

| Option   | Values                                         | Default       |
| -------- | ---------------------------------------------- | ------------- |
| `paper`  | `'letter'`, `'a4'` or `{ width, height }`      | `'letter'`    |
| `margin` | one length, or `{ top, right, bottom, left }`  | `0`           |
| `sheets` | sheets allowed                                 | `1`           |
| `log`    | a function that receives the report, or `null` | `console.log` |

A length is a number of CSS pixels or a string in `px`, `in`, `cm` or `mm`.

The result is `{ ok, sheets, problems, report, pdf }`. Each problem is
`{ kind, element, by, unit, message }`, where `kind` is `cut`, `too-wide` or `extra-sheets`.
`pdf` is the PDF the sheets were counted in.

## Pages you do not trust

The page needs **JavaScript on**: layout-guards throws in some pages when a browser context has it
off. To stop the page's own scripts, give it a `script-src 'none'` Content-Security-Policy instead.
Playwright's own calls still run.

<!-- safe-load -->
```js
// A made-up address that is answered here, so nothing is looked up or fetched for it.
const address = 'http://untrusted.invalid/';
await page.route(address, (route) =>
  route.fulfill({
    contentType: 'text/html; charset=utf-8',
    headers: { 'Content-Security-Policy': "script-src 'none'" },
    body: html,
  }),
);
await page.goto(address);
```

A response header covers the whole document. A `<meta>` tag added to the HTML only covers what
follows it, and finding the right place for it in untrusted HTML is easy to get wrong. For a page
already served over HTTP, add the header to its response in `page.route`.
This blocks scripts, not network requests; block those too if the page must not load anything.

## What it does to the page

- It checks with the print styles, at the size of the printable area.
- Paper cannot scroll or hover: words hidden in a scrolling box, or behind an ellipsis with a full
  `title`, count as cut. A scrolling box is reported as `overflow:hidden`, which it is set to while
  checked.
- Your `paper` and `margin` replace the page's `@page` size and margins, so pass the ones you print
  with. The page's rules are put back afterwards. A stylesheet from another origin cannot be read,
  so its `!important` `@page` rules would still apply.
- Absolutely positioned or fixed elements with no words and no image are not checked for being cut.
- It puts the viewport back and removes what it added. It leaves print media emulation off.

## Limits

These are reported by none of the three checks:

- words past the left or top edge of the paper (on a right-to-left page, the right or top edge);
- words in a fixed box that runs past any edge;
- words under `aria-hidden="true"` or `inert`, which layout-guards skips.

Also:

- Chrome only shrinks so far. Past that it drops what is still too wide; the check reports the page
  as `too-wide` and does not list those words as cut.
- The element named for extra sheets is the lowest one past the allowed height. It is `null` when
  a forced page break, not height, causes the extra sheet.
- Named pages (`page: name`) with their own margins are not covered by the tests.

## Licence

MIT
