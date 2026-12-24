import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { classCsvTemplate } from '../../src/import/template.js';
import { createTestPool, hasTestDb, resetData } from '../helpers/db.js';
import { insertActiveModel } from '../helpers/model.js';
import { createTestApp, insertUser, loggedInClient } from '../helpers/app.js';

const HEADER =
  'student_no,first_name,last_name,attendance_rate,study_hours_week,prelim_grade,midterm_grade,quiz_avg,activity_avg,prev_gwa,participation';
const student = (no, first, last) => `${no},${first},${last},52,2,4.5,4.5,45,50,3.6,3`;
const MARIA = student('2024-0001', 'Maria', 'Santos');
const JOSE = student('2024-0002', 'Jose', 'Reyes');

describe.skipIf(!hasTestDb)('gaps found before the second defense', () => {
  let pool;
  let app;
  let adviser;
  let client;
  let admin;

  const send = (lines, extra = {}, who = client) =>
    who.post('/api/adviser/import', {
      sectionCode: 'BSIT-3A',
      subjectCode: 'CC 316',
      program: 'BSIT',
      yearLevel: 3,
      csv: `${[HEADER, ...lines].join('\n')}\n`,
      ...extra,
    });
  const names = async () =>
    (
      await pool.query(
        `SELECT s.student_no, s.first_name, s.last_name, s.subject_code, sec.code
         FROM students s LEFT JOIN sections sec ON sec.id = s.section_id
         ORDER BY s.student_no, s.subject_code`,
      )
    ).rows;
  const makeAccount = (studentNo) =>
    admin.post('/api/admin/users', { email: 'maria@school.edu', role: 'student', studentNo });
  const fullName = async () =>
    (await pool.query(`SELECT full_name FROM users WHERE email = 'maria@school.edu'`)).rows[0]
      .full_name;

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

  describe('one student number, two different names', () => {
    it('is refused in another subject, so nobody joins the wrong login', async () => {
      await send([MARIA]);
      const other = await loggedInClient(app, await insertUser(pool, { role: 'adviser' }));
      const res = await send(
        [student('2024-0001', 'Pedro', 'Santos')],
        { subjectCode: 'PC 318' },
        other,
      );

      expect(res.status).toBe(400);
      expect(res.body.error.details.errors).toEqual([
        expect.objectContaining({ line: 2, column: 'student_no' }),
      ]);
      expect(JSON.stringify(res.body)).not.toContain('Maria');
      expect(await names()).toHaveLength(1);
    });

    it('allows the same name typed with other capitals, spaces or accents', async () => {
      await send([student('2024-0001', 'Niño', 'Dela Peña')]);
      const res = await send([student('2024-0001', 'nino', 'DELA  PENA')], {
        subjectCode: 'PC 318',
      });
      expect(res.status).toBe(200);
    });

    it('is refused on a re-import when the whole name changed', async () => {
      await send([MARIA]);
      const res = await send([student('2024-0001', 'Pedro', 'Cruz')]);
      expect(res.status).toBe(400);
      expect((await names())[0]).toMatchObject({ first_name: 'Maria', last_name: 'Santos' });
    });

    it('lets one part of a name be corrected, and the account follows', async () => {
      await send([MARIA]);
      expect((await makeAccount('2024-0001')).status).toBe(201);
      const res = await send([student('2024-0001', 'Maria Clara', 'Santos')]);

      expect(res.status).toBe(200);
      expect(await fullName()).toBe('Maria Clara Santos');
    });

    it('does not happen with the CSV template, whose numbers are sample ones', () => {
      expect(classCsvTemplate()).not.toMatch(/^2024-/m);
    });
  });

  it('frees a mistyped number once nothing hangs on it, but not while an account does', async () => {
    await send([MARIA, JOSE]);
    await send([MARIA], { confirmRemovals: true });
    const reused = await send([MARIA, student('2024-0002', 'Liza', 'Ong')]);
    expect(reused.status).toBe(200);

    expect((await makeAccount('2024-0001')).status).toBe(201);
    await send([student('2024-0002', 'Liza', 'Ong')], { confirmRemovals: true });
    const taken = await send([student('2024-0001', 'Pedro', 'Cruz')]);
    expect(taken.status).toBe(400);
  });

  it('asks before moving students out of another section', async () => {
    await send([MARIA, JOSE]);
    const asked = await send([MARIA], { sectionCode: 'BSIT-3D' });

    expect(asked.status).toBe(409);
    expect(asked.body.error.code).toBe('CONFIRM_REMOVALS');
    expect(asked.body.error.message).toContain('moves 1 student here from BSIT-3A');
    expect(asked.body.error.details.movedNos).toEqual(['2024-0001']);
    expect((await names()).map((r) => r.code)).toEqual(['BSIT-3A', 'BSIT-3A']);

    const moved = await send([MARIA], { sectionCode: 'BSIT-3D', confirmRemovals: true });
    expect(moved.status).toBe(200);
    expect((await names()).map((r) => r.code)).toEqual(['BSIT-3D', 'BSIT-3A']);
  });

  it('does not let an adviser with class records change role and strand them', async () => {
    await send([MARIA]);
    const res = await admin.patch(`/api/admin/users/${adviser.id}`, { role: 'admin' });

    expect(res.status).toBe(409);
    expect(res.body.error.fields.role).toContain('class records');
    const { rows } = await pool.query('SELECT role FROM users WHERE id = $1', [adviser.id]);
    expect(rows[0].role).toBe('adviser');
  });

  it('refuses a file whose letters could not be read, instead of saving broken names', async () => {
    const res = await send([student('2024-0003', 'Ni\uFFFDo', 'Pe\uFFFDa')]);
    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('CSV UTF-8');
    expect(await names()).toEqual([]);
  });
});
