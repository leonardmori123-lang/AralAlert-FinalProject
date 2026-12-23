import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUBJECTS } from '../../src/ml/subject.js';
import { ROOT_DIR } from '../../src/paths.js';

const read = (file) => readFileSync(path.join(ROOT_DIR, file), 'utf8');
const page = read('public/adviser/import.html');
const script = read('public/js/pages/adviser-import.js');

describe('the Import page subject', () => {
  it('is a dropdown of the subjects the server accepts, CC 316 selected', () => {
    const select = page.match(/<select id="subjectCode"[^]*?<\/select>/)[0];
    const values = [...select.matchAll(/value="([^"]*)"/g)].map((m) => m[1]);
    expect(values).toEqual(SUBJECTS.map((s) => s.code));
    for (const subject of SUBJECTS) expect(select).toContain(subject.name);
    expect(select).toMatch(/value="CC 316" selected/);
  });

  it('sends the chosen subject to the server and shows the model warning', () => {
    expect(script).toContain('subjectCode: subjectInput.value');
    expect(script).toContain('modelNote');
  });
});
