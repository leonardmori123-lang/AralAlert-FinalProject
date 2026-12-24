import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { SUBJECT, SUBJECTS } from '../../src/ml/subject.js';
import { createTestPool, hasTestDb, resetData } from '../helpers/db.js';
import { insertActiveModel } from '../helpers/model.js';
import { createTestApp, insertUser, loggedInClient } from '../helpers/app.js';

const HEADER =
  'student_no,first_name,last_name,attendance_rate,study_hours_week,prelim_grade,midterm_grade,quiz_avg,activity_avg,prev_gwa,participation';
const STRONG = '2024-0001,Maria,Santos,98,15,1.25,1.5,95,96,1.5,9';
const WEAK = '2024-0002,Jose,Reyes,52,2,4.5,4.5,45,50,3.6,3';
const csv = (...lines) => `${[HEADER, ...lines].join('\n')}\n`;
const DB = 'PC 318';

describe.skipIf(!hasTestDb)('more than one subject', () => {
  let pool;
  let app;
  let adviser;
  let client;
  let admin;

  const importClass = (subjectCode, lines = [STRONG, WEAK], who = client, extra = {}) =>
    who.post('/api/adviser/import', {
      sectionCode: 'BSIT-3A',
      subjectCode,
      program: 'BSIT',
      yearLevel: 3,
      csv: csv(...lines),
      ...extra,
    });
  const worklist = async (subject, who = client) =>
    (
      await who.get(
        `/api/adviser/worklist${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`,
      )
    ).body;
  const rows = async (studentNo) =>
    (
      await pool.query(
        `SELECT s.id, s.subject_code, s.user_id, sec.subject_code AS class_subject,
                (SELECT count(*)::int FROM student_records r WHERE r.student_id = s.id) AS records
         FROM students s LEFT JOIN sections sec ON sec.id = s.section_id
         WHERE s.student_no = $1 ORDER BY s.subject_code`,
        [studentNo],
      )
    ).rows;

  beforeAll(async () => {
    pool = await createTestPool();
  });
  afterAll(async () => {
    await pool.end();
  });
  beforeEach(async () => {
    await resetData(pool);
    await pool.query(
      `INSERT INTO terms (school_year, semester, is_current) VALUES ('2026-2027', '1st', true)`,
    );
    await insertActiveModel(pool);
    app = createTestApp(pool, { loginRateLimit: { limit: 1000 } });
    adviser = await insertUser(pool, { role: 'adviser' });
    client = await loggedInClient(app, adviser);
    admin = await loggedInClient(app, await insertUser(pool, { role: 'admin' }));
  });

  // The admin makes the account for a student number, then the student signs in.
  async function accountFor(studentNo, email = 'jose@school.edu') {
    const made = await admin.post('/api/admin/users', { email, role: 'student', studentNo });
    expect(made.status).toBe(201);
    await pool.query('UPDATE users SET must_change_password = false WHERE email = $1', [email]);
    return loggedInClient(app, { email, password: made.body.temporaryPassword });
  }

  it('offers CC 316 first, then PC 315, PC 316 and PC 318', () => {
    expect(SUBJECTS.map((s) => s.code)).toEqual(['CC 316', 'PC 315', 'PC 316', 'PC 318']);
    expect(SUBJECTS[0]).toBe(SUBJECT);
  });

  it('keeps each subject apart when the same students are in both', async () => {
    await importClass(SUBJECT.code);
    const res = await importClass(DB, [WEAK]);

    expect(res.status).toBe(200);
    expect(res.body.subject).toEqual({ code: DB, name: 'Database Management Systems' });
    expect(res.body.students).toMatchObject({ total: 1, created: 1, removed: 0 });
    expect(await rows('2024-0002')).toMatchObject([
      { subject_code: 'CC 316', class_subject: 'CC 316', records: 1 },
      { subject_code: DB, class_subject: DB, records: 1 },
    ]);
    expect((await worklist()).students).toHaveLength(2);
    expect((await worklist(DB)).students.map((s) => s.lastName)).toEqual(['Reyes']);
  });

  it('does not remove anyone from another subject on a re-import', async () => {
    await importClass(DB);
    await importClass(SUBJECT.code);
    await importClass(SUBJECT.code, [STRONG], client, { confirmRemovals: true });

    expect((await worklist()).students).toHaveLength(1);
    expect((await worklist(DB)).students).toHaveLength(2);
  });

  it('shows CC 316 unless another subject is asked for, and says when one is empty', async () => {
    await importClass(SUBJECT.code);
    const main = await worklist();
    expect(main.subject.code).toBe('CC 316');
    expect(main.subjects.map((s) => s.code)).toEqual(SUBJECTS.map((s) => s.code));
    expect(main.modelNote).toBeNull();

    const empty = await worklist('PC 315');
    expect(empty).toMatchObject({ subject: { code: 'PC 315' }, students: [] });
    expect(empty.modelNote).toContain('not made or tested for PC 315');

    expect((await worklist('XX 999')).subject.code).toBe('CC 316');
  });

  it('words the advice for the subject of the class', async () => {
    await importClass(DB, [WEAK]);
    const [row] = (await worklist(DB)).students;
    const detail = (await client.get(`/api/adviser/students/${row.id}`)).body;

    expect(detail.subject.code).toBe(DB);
    expect(detail.modelNote).toContain('PC 318');
    const advice = JSON.stringify([row.action, detail.latest.recommendations]);
    expect(advice).toContain('PC 318');
    expect(advice).not.toContain('CC 316');
  });

  it('downloads the chosen subject only', async () => {
    await importClass(SUBJECT.code);
    await importClass(DB, [WEAK]);
    const res = await client.get('/api/adviser/worklist.csv?subject=PC%20318');

    expect(res.headers['content-disposition']).toContain('worklist-PC318-');
    expect(res.text).toContain('Reyes');
    expect(res.text).not.toContain('Santos');
  });

  it('lets another adviser take the same student for a different subject only', async () => {
    await importClass(SUBJECT.code);
    const other = await loggedInClient(app, await insertUser(pool, { role: 'adviser' }));

    const same = await importClass(SUBJECT.code, [WEAK], other, { sectionCode: 'BSIT-3B' });
    expect(same.status).toBe(400);
    const different = await importClass(DB, [WEAK], other, { sectionCode: 'BSIT-3B' });
    expect(different.status).toBe(200);
    expect((await worklist(DB, other)).students).toHaveLength(1);
    expect((await worklist(DB)).students).toEqual([]);
  });

  it('covers a subject imported after the account was made', async () => {
    await importClass(SUBJECT.code);
    const jose = await accountFor('2024-0002');
    await importClass(DB, [WEAK]);
    await importClass(DB, [WEAK]); // a second upload of a linked student must still work

    const linked = await rows('2024-0002');
    expect(linked[1].user_id).toBe(linked[0].user_id);
    expect(linked[0].user_id).not.toBeNull();
    const status = (await jose.get('/api/student/status')).body;
    expect(status.subjects.map((s) => s.code)).toEqual(['CC 316', DB]);
  });

  it('shows the student each of their subjects, CC 316 first', async () => {
    await importClass(DB, [WEAK]);
    await importClass(SUBJECT.code);
    const jose = await accountFor('2024-0002');

    const main = (await jose.get('/api/student/status')).body;
    expect(main.subject.code).toBe('CC 316');
    expect(main.modelNote).toBeNull();
    const second = (await jose.get('/api/student/status?subject=PC%20318')).body;
    expect(second.subject.code).toBe(DB);
    expect(second.modelNote).toContain('PC 318');
    expect(JSON.stringify(second.actions)).not.toContain('CC 316');
    for (const r of second.reasons) expect(r.text).toContain('the subject the model was made for');
  });

  it('keeps showing the subjects the student is still in after leaving one', async () => {
    await importClass(SUBJECT.code);
    await importClass(DB, [WEAK]);
    const jose = await accountFor('2024-0002');
    await importClass(SUBJECT.code, [STRONG], client, { confirmRemovals: true });

    const status = (await jose.get('/api/student/status')).body;
    expect(status.subject.code).toBe(DB);
    expect(status.subjects).toHaveLength(1);
  });

  it('names the subject on each shared note', async () => {
    await importClass(SUBJECT.code);
    await importClass(DB, [WEAK]);
    for (const subject of [SUBJECT.code, DB]) {
      const student = (await worklist(subject)).students.find((s) => s.studentNo === '2024-0002');
      await client.post(`/api/adviser/students/${student.id}/followups`, {
        notes: `About ${subject}.`,
        visibleToStudent: true,
      });
    }
    const jose = await accountFor('2024-0002');
    const { notes } = (await jose.get('/api/student/notes')).body;
    expect(notes.map((n) => [n.subjectCode, n.notes])).toEqual([
      [DB, 'About PC 318.'],
      ['CC 316', 'About CC 316.'],
    ]);
  });

  it('counts a student in two subjects once', async () => {
    await importClass(SUBJECT.code);
    await importClass(DB);
    const check = (await admin.get(`/api/admin/users/${adviser.id}/delete-check`)).body;
    expect(check).toMatchObject({ classRecords: 2, students: 2 });
    const overview = (await admin.get('/api/admin/overview')).body;
    expect(overview.sections.map((s) => s.subjectCode)).toEqual(['CC 316', DB]);
  });
});
