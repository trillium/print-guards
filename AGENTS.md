# print-guards

One function, `checkPrint(page, options)`, that says whether an HTML page will print with words cut
off, shrunk, or on too many sheets. Plain JavaScript with types; no build step.

## Commands

- `pnpm install`, then once per clone: `git config core.hooksPath .githooks`
- `pnpm exec playwright install chromium`
- `pnpm check` runs everything CI runs. It needs `gitleaks` on the PATH.

## Rules

Every rule and what enforces it is in [ENFORCEMENT.md](ENFORCEMENT.md).

- `src/in-page.js` functions run inside the browser, one at a time: none may use outside names.
- No `prepare` or `postinstall` script: package managers run or block them on a GitHub install.
