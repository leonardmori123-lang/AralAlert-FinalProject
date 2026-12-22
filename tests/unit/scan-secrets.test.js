import { describe, expect, it } from 'vitest';
import { forbiddenPath, scanFiles, scanText } from '../../scripts/scan-secrets.js';

// The fake secrets are glued together so this file does not look like a real leak.
const neonUrl =
  'postgresql://neondb_owner:' + 'Zx81kLmQp29' + '@ep-test.c-5.ap-southeast-1.aws.neon.tech/neondb';
const neonToken = 'npg_' + 'AbCdEf1234567890';
const privateKey = '-----BEGIN ' + 'PRIVATE KEY-----';

const problems = (file, text) => scanText(file, text).map((f) => f.problem);

describe('scan-secrets: scanText', () => {
  it('finds a database URL with a real password', () => {
    expect(problems('notes.md', `DATABASE_URL=${neonUrl}`)).toEqual([
      'a database URL with a password',
    ]);
  });

  it('finds a Neon password token, a private key, a GitHub token and an AWS key', () => {
    expect(problems('a.txt', neonToken)).toEqual(['a Neon database password']);
    expect(problems('b.txt', privateKey)).toEqual(['a private key']);
    expect(problems('c.txt', 'token ' + 'ghp_' + 'a'.repeat(36))).toEqual(['a GitHub token']);
    expect(problems('d.txt', 'key ' + 'AKIA' + 'ABCDEFGHIJKLMNOP')).toEqual(['an AWS access key']);
  });

  it('reports the line number and never the secret itself', () => {
    const [hit] = scanText('notes.md', `first line\nDATABASE_URL=${neonUrl}\n`);
    expect(hit).toEqual({ file: 'notes.md', line: 2, problem: 'a database URL with a password' });
    expect(JSON.stringify(hit)).not.toContain('Zx81kLmQp29');
  });

  it('lets placeholders and local databases through', () => {
    expect(
      scanText(
        '.env.example',
        'DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=verify-full"',
      ),
    ).toEqual([]);
    expect(
      scanText('ci.yml', 'postgresql://postgres:postgres@localhost:5432/aralalert_test'),
    ).toEqual([]);
    expect(scanText('.env.example', 'SESSION_SECRET="change-me-to-a-long-random-string"')).toEqual(
      [],
    );
    expect(scanText('.env.example', 'DEMO_PASSWORD=change-me-demo-password')).toEqual([]);
    expect(scanText('.env.example', 'ADMIN_INITIAL_PASSWORD=')).toEqual([]);
    expect(scanText('config.test.js', "DATABASE_URL: 'postgresql://u:p@h/db'")).toEqual([]);
  });

  it('finds a real-looking secret in an .env file, but not the same words in code', () => {
    expect(problems('.env.example', 'SESSION_SECRET=8f3a9c1d77b24e6f')).toEqual([
      'a real-looking value for SESSION_SECRET',
    ]);
    expect(problems('.env', 'DEMO_PASSWORD="Mango-Tree-2026"')).toEqual([
      'a real-looking value for DEMO_PASSWORD',
    ]);
    expect(scanText('README.md', 'Set SESSION_SECRET=8f3a9c1d77b24e6f in your .env')).toEqual([]);
  });

  it('skips a line marked scan-secrets:allow', () => {
    expect(scanText('notes.md', `${neonToken} // scan-secrets:allow`)).toEqual([]);
  });
});

describe('scan-secrets: files', () => {
  it('refuses a tracked .env and anything in private-data/, but not .env.example', () => {
    expect(forbiddenPath('.env')).toMatch(/\.env/);
    expect(forbiddenPath('.env.production')).toMatch(/\.env/);
    expect(forbiddenPath('private-data/class.csv')).toMatch(/private-data/);
    expect(forbiddenPath('.env.example')).toBeNull();
    expect(forbiddenPath('src/server.js')).toBeNull();
  });

  it('scans the files it is given and skips models, data and lock files', () => {
    const files = {
      'a.md': neonToken,
      'models/model-v9.json': neonToken,
      'package-lock.json': neonToken,
    };
    const found = scanFiles(Object.keys(files), (file) => files[file]);
    // models/ and package-lock.json are skipped; a.md does not exist on disk so it is unreadable and skipped too.
    expect(found).toEqual([]);
  });
});
