import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { findSubject } from '../../src/ml/subject.js';
import { ROOT_DIR } from '../../src/paths.js';
import { studentReasons } from '../../src/services/student-advice.js';

const read = (file) => readFileSync(path.join(ROOT_DIR, file), 'utf8').replace(/\s+/g, ' ');
const reason = [{ feature: 'quiz_avg', direction: 'worse' }];

describe('wording that must match what the system does', () => {
  it('names CC 316 as the comparison, also on another subject', () => {
    const [main] = studentReasons(reason);
    const [other] = studentReasons(reason, { subject: findSubject('PC 318') });
    expect(main.text).toBe(
      'Compared with students who are doing well in CC 316, your quiz average is lower.',
    );
    expect(other.text).toBe(
      'Compared with students who are doing well in CC 316, the subject the model was made for, your quiz average is lower.',
    );
  });

  it('does not tell visitors that students never see follow-up notes', () => {
    expect(read('public/index.html')).not.toContain('vote shares or follow-up notes');
    expect(read('public/index.html')).toContain('the adviser chose to share');
  });

  it('asks about moved students as well as missing ones', () => {
    expect(read('public/adviser/import.html')).toContain('Change your class lists?');
  });
});
