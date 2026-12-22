// Turns the worklist into a CSV file an adviser can open in Excel or Google Sheets.

const BOM = '\uFEFF'; // so Excel shows names like Niño correctly
const NEWLINE = '\r\n';

const HEADER = [
  'Student number',
  'Last name',
  'First name',
  'Section',
  'Risk level',
  'At-Risk vote (%)',
  'Moved since last import',
  'Borderline',
  'Less certain',
  'Top reason',
  'Suggested action',
  'Scored on',
];

const MOVED = { better: 'Better', worse: 'Worse', same: 'Same', none: '' };

// One cell. Text that starts with = + - @ would be run as a formula by a spreadsheet, so a
// student named =HYPERLINK(...) is saved as plain text with a leading apostrophe.
export function csvCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return String(value);
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

const day = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

export function worklistCsv(students) {
  const rows = students.map((s) => [
    s.studentNo,
    s.lastName,
    s.firstName,
    s.sectionCode,
    s.riskLevel ?? 'Not scored yet',
    s.atRiskShare === null || s.atRiskShare === undefined ? '' : Math.round(s.atRiskShare * 100),
    MOVED[s.moved] ?? '',
    s.borderline ? 'Yes' : 'No',
    s.lowConfidence ? 'Yes' : 'No',
    s.topReason ?? '',
    s.action ?? '',
    day(s.scoredAt),
  ]);
  return BOM + [HEADER, ...rows].map((row) => row.map(csvCell).join(',')).join(NEWLINE) + NEWLINE;
}

export function worklistFileName(subjectCode, date = new Date()) {
  const subject = String(subjectCode).replace(/[^A-Za-z0-9]+/g, '');
  return `worklist-${subject}-${date.toISOString().slice(0, 10)}.csv`;
}
