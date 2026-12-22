import { describe, expect, it } from 'vitest';
import { csvCell, worklistCsv, worklistFileName } from '../../src/services/worklist-csv.js';

const student = (overrides = {}) => ({
  studentNo: '2024-0001',
  lastName: 'Cruz',
  firstName: 'Ana',
  sectionCode: 'BSIT-3A',
  riskLevel: 'At-Risk',
  atRiskShare: 0.784,
  moved: 'worse',
  borderline: false,
  lowConfidence: false,
  topReason: 'Attendance is 62%, lower than the 91% of a typical Good student.',
  action: 'Meet the student this week and agree on a recovery plan.',
  scoredAt: '2026-12-16T09:30:00.000Z',
  ...overrides,
});

describe('csvCell', () => {
  it('leaves plain text and numbers alone', () => {
    expect(csvCell('Cruz')).toBe('Cruz');
    expect(csvCell(78)).toBe('78');
    expect(csvCell(null)).toBe('');
    expect(csvCell(undefined)).toBe('');
  });

  it('quotes text with a comma, a quote or a new line, and doubles the quotes', () => {
    expect(csvCell('Cruz, Ana')).toBe('"Cruz, Ana"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('two\nlines')).toBe('"two\nlines"');
  });

  it('turns anything a spreadsheet would run as a formula into plain text', () => {
    expect(csvCell('=HYPERLINK("http://x.test")')).toBe(`"'=HYPERLINK(""http://x.test"")"`);
    expect(csvCell('+1')).toBe("'+1");
    expect(csvCell('-2')).toBe("'-2");
    expect(csvCell('@cmd')).toBe("'@cmd");
  });

  it('keeps accented names as they are', () => {
    expect(csvCell('Niño')).toBe('Niño');
  });
});

describe('worklistCsv', () => {
  const lines = (csv) =>
    csv
      .replace(/^\uFEFF/, '')
      .trimEnd()
      .split('\r\n');

  it('starts with a byte order mark so Excel reads the names right, and has the header', () => {
    const csv = worklistCsv([]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(lines(csv)).toEqual([
      'Student number,Last name,First name,Section,Risk level,At-Risk vote (%),Moved since last import,Borderline,Less certain,Top reason,Suggested action,Scored on',
    ]);
  });

  it('writes one row per student, in the order it was given', () => {
    const [, first, second] = lines(
      worklistCsv([student(), student({ studentNo: '2024-0002', lastName: 'Reyes' })]),
    );
    expect(first).toBe(
      '2024-0001,Cruz,Ana,BSIT-3A,At-Risk,78,Worse,No,No,"Attendance is 62%, lower than the 91% of a typical Good student.",Meet the student this week and agree on a recovery plan.,2026-12-16',
    );
    expect(second.startsWith('2024-0002,Reyes,')).toBe(true);
  });

  it('shows borderline, less certain and moved in words', () => {
    const [, row] = lines(
      worklistCsv([student({ borderline: true, lowConfidence: true, moved: 'better' })]),
    );
    expect(row).toContain(',Better,Yes,Yes,');
  });

  it('writes an unscored student with empty reason and action', () => {
    const [, row] = lines(
      worklistCsv([
        student({
          riskLevel: null,
          atRiskShare: null,
          moved: 'none',
          topReason: null,
          action: null,
          scoredAt: null,
        }),
      ]),
    );
    expect(row).toBe('2024-0001,Cruz,Ana,BSIT-3A,Not scored yet,,,No,No,,,');
  });
});

describe('worklistFileName', () => {
  it('names the subject and the day', () => {
    expect(worklistFileName('CC 316', new Date('2026-12-18T10:00:00Z'))).toBe(
      'worklist-CC316-2026-12-18.csv',
    );
  });
});
