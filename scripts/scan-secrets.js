// Looks for passwords, keys and database strings that should never be committed.
// Run it with: npm run scan-secrets   (CI runs it on every push).
//
// It reads every file Git tracks, plus new files that are not ignored, so a secret is
// caught before the commit. It prints the file, the line and the kind of secret, and
// never the secret itself. To allow a harmless line, add "scan-secrets:allow" to it.

import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const MAX_BYTES = 1_000_000;
const SKIP_PATH = [
  /^package-lock\.json$/,
  /^models\//,
  /^data\//,
  /^demo\//,
  /^docs\/screenshots\//,
  /\.(png|jpe?g|gif|webp|pdf|ico|woff2?|zip)$/i,
];
const ALLOW_MARKER = 'scan-secrets:allow';

// Words that show a value is only an example.
const PLACEHOLDER =
  /^(change-?me|password|passw0rd|secret|example|placeholder|your[-_ ]|x{3,}|\*{3,}|<.*>|\$\{.*\}|\.{3})/i;
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\]|host|db|postgres)(:\d+)?$/i;

const DATABASE_URL = /postgres(?:ql)?:\/\/([^:/\s"'@]+):([^@\s"']+)@([^/\s"'?]+)/g;
const ENV_SECRET =
  /^\s*(?:export\s+)?(SESSION_SECRET|ADMIN_INITIAL_PASSWORD|DEMO_PASSWORD)\s*=\s*["']?([^"'\s#]*)/;

const TOKEN_RULES = [
  ['a Neon database password', /\bnpg_[A-Za-z0-9]{8,}\b/],
  ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['a GitHub token', /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
  ['an AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
];

const isEnvFile = (file) => /(^|\/)\.env(\.[\w.-]+)?$/.test(file) || /\.env$/.test(file);

// Checks one file's text. Returns [{ file, line, problem }].
export function scanText(file, text) {
  const found = [];
  const add = (index, problem) => found.push({ file, line: index + 1, problem });

  text.split(/\r?\n/).forEach((line, index) => {
    if (line.includes(ALLOW_MARKER)) return;

    for (const [problem, pattern] of TOKEN_RULES) {
      if (pattern.test(line)) add(index, problem);
    }

    for (const match of line.matchAll(DATABASE_URL)) {
      const [, , password, host] = match;
      // Real passwords are long. Short ones like u:p@h are made-up values in tests.
      if (password.length < 8 || LOCAL_HOST.test(host) || PLACEHOLDER.test(password)) continue;
      add(index, 'a database URL with a password');
    }

    if (isEnvFile(file)) {
      const setting = ENV_SECRET.exec(line);
      if (setting && setting[2] !== '' && !PLACEHOLDER.test(setting[2])) {
        add(index, `a real-looking value for ${setting[1]}`);
      }
    }
  });
  return found;
}

// Files that must never be committed at all, whatever they contain.
export function forbiddenPath(file) {
  if (/(^|\/)\.env(\.[\w.-]+)?$/.test(file) && !/\.example$/.test(file)) {
    return 'an .env file (keep it out of Git)';
  }
  if (/^private-data\//.test(file))
    return 'a file from private-data/ (real records stay out of Git)';
  return null;
}

export function scanFiles(files, read = (file) => readFileSync(file, 'utf8')) {
  const found = [];
  for (const file of files) {
    const reason = forbiddenPath(file);
    if (reason) found.push({ file, line: 1, problem: reason });
    if (SKIP_PATH.some((pattern) => pattern.test(file))) continue;
    let text;
    try {
      if (statSync(file).size > MAX_BYTES) continue;
      text = read(file);
    } catch {
      continue; // deleted or unreadable
    }
    found.push(...scanText(file, text));
  }
  return found;
}

export function listFiles() {
  const out = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  return out.split('\0').filter(Boolean);
}

function main() {
  const files = listFiles();
  const found = scanFiles(files);
  if (found.length === 0) {
    console.log(`No secrets found in ${files.length} files.`);
    return;
  }
  console.error(
    'Possible secrets found. Remove them, change the password if it was real, and run again:',
  );
  for (const { file, line, problem } of found) console.error(`  ${file}:${line}  ${problem}`);
  process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
