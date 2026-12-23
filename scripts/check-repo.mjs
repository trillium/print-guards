// The rules Biome and tsc cannot hold. See ENFORCEMENT.md.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const LINE_LIMIT = 250;
const SECRET_FILE =
  /(\.(p8|p12|pfx|mobileprovision|provisionprofile|pem|key|keychain)$)|^AuthKey_|^\.env/;
const OTHER_LOCK = /^(package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|bun\.lockb?)$/;
const UNLIMITED = new Set(['pnpm-lock.yaml', 'LICENSE']);
const LAYOUT =
  /^(src|test|scripts|\.githooks|\.github)\/|^(\.gitignore|\.gitleaks\.toml|AGENTS\.md|CLAUDE\.md|ENFORCEMENT\.md|LICENSE|README\.md|biome\.json|package\.json|pnpm-lock\.yaml|tsconfig\.json)$/;

const files = execFileSync(
  'git',
  ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
  {
    encoding: 'utf8',
  },
)
  .split('\0')
  .filter(Boolean);

const faults = [];
for (const file of files) {
  const name = basename(file);
  if (SECRET_FILE.test(name)) faults.push(`${file}: a signing or secret file`);
  if (OTHER_LOCK.test(name)) faults.push(`${file}: this project's lock file is pnpm-lock.yaml`);
  if (!LAYOUT.test(file)) faults.push(`${file}: outside the folder structure`);
  if (UNLIMITED.has(name)) continue;
  const lines = readFileSync(file, 'utf8').split('\n').length - 1;
  if (lines > LINE_LIMIT) faults.push(`${file}: ${lines} lines, over ${LINE_LIMIT}; split it`);
}
if (faults.length) {
  console.error(faults.join('\n'));
  process.exit(1);
}
