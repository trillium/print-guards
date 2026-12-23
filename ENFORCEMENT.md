# Enforcement

| Rule                                                      | Enforcer                                                    |
| --------------------------------------------------------- | ----------------------------------------------------------- |
| Format and lint, no explicit `any` in TypeScript          | `biome.json` (`pnpm lint`, pre-commit, CI)                  |
| No explicit `any` in JSDoc                                | `scripts/check-repo.mjs` (pre-commit, CI)                   |
| No install or `prepare` script                            | `scripts/check-repo.mjs` (pre-commit, CI)                   |
| In-page functions use no outside names                    | `test/`, which runs each in a real page (CI)                |
| Strict types, JavaScript checked against `src/types.d.ts` | `tsconfig.json` (`pnpm types`, CI)                          |
| No file over 250 lines (lock file and licence aside)      | `scripts/check-repo.mjs` (pre-commit, CI)                   |
| Folder structure                                          | `scripts/check-repo.mjs` (pre-commit, CI)                   |
| pnpm lock file only                                       | `scripts/check-repo.mjs` (pre-commit, CI)                   |
| No signing or secret files by name                        | `scripts/check-repo.mjs` (pre-commit, CI)                   |
| No secrets in content                                     | gitleaks, `.gitleaks.toml` (pre-commit, `pnpm secrets`, CI) |
| Conventional commit subjects                              | `.githooks/commit-msg`                                      |
| No direct push to `main`                                  | `.githooks/pre-push`                                        |
| The three answers, and scripts blocked the README's way   | `test/` (`pnpm test`, CI)                                   |

## Canon modules

| Module                                                                   | Here                                                                              |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| linting                                                                  | applied: Biome                                                                    |
| testing                                                                  | swapped: `node:test` driving Playwright's Chromium; no components to unit test    |
| ci                                                                       | applied: GitHub Actions runs `pnpm check` on a GitHub-hosted runner               |
| hooks                                                                    | swapped: `.githooks/`, since a `prepare` script would run on every GitHub install |
| agent-guardrails                                                         | applied: `AGENTS.md`, this table                                                  |
| no-comments                                                              | not applicable: comments here record browser behaviour the code cannot show       |
| spellcheck                                                               | not applicable: a handful of prose files                                          |
| analytics, auth, errors, email, feedtack, data-seam, migration-allocator | not applicable: a library with no service, users or data                          |
| design-system, styling, css-normalize, theming, content-acceptance       | not applicable: no user interface                                                 |
