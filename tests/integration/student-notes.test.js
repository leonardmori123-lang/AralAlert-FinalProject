import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { insertSection, insertStudent, insertTerm } from '../helpers/adviser.js';
import { createTestPool, hasTestDb, resetData } from '../helpers/db.js';
import { createTestApp, insertUser, loggedInClient, newClient } from '../helpers/app.js';
import { UNLINKED_MESSAGE } from '../../src/services/student-advice.js';

describe.skipIf(!hasTestDb)('adviser notes shared with the student', () => {
  let pool;
  let app;
  let termId;
  let sectionId;
  let adviser;
  let client;
  let student;

  const url = (id = student.id) => `/api/adviser/students/${id}/followups`;
  const add = async (body, id) => (await client.post(url(id), body)).body.followup;
  const saved = async () => (await pool.query('SELECT * FROM interventions ORDER BY id')).rows;

  beforeAll(async () => {
    pool = await createTestPool();
  });
  afterAll(async () => {
    await pool.end();
  });
  beforeEach(async () => {
    await resetData(pool);
    app = createTestApp(pool, { loginRateLimit: { limit: 1000 } });
    adviser = await insertUser(pool, { role: 'adviser', fullName: 'Ana Reyes' });
    client = await loggedInClient(app, adviser);
    termId = await insertTerm(pool);
    sectionId = await insertSection(pool, { code: 'BSIT-3A', adviserId: adviser.id, termId });
    student = await insertStudent(pool, { sectionId, termId });
  });

  async function accountFor(record) {
    const user = await insertUser(pool, { role: 'student' });
    await pool.query('UPDATE students SET user_id = $1 WHERE id = $2', [user.id, record.id]);
    return loggedInClient(app, user);
  }
  const notesOf = async (who) => (await who.get('/api/student/notes')).body.notes;

  it('saves whether the student may see a note, private unless asked', async () => {
    expect(await add({ notes: 'Shared.', visibleToStudent: true })).toMatchObject({
      visibleToStudent: true,
    });
    expect(await add({ notes: 'Unsaid.' })).toMatchObject({ visibleToStudent: false });
    expect((await saved()).map((r) => r.visible_to_student)).toEqual([true, false]);
  });

  it('keeps a row written without the new column private, as old notes are', async () => {
    await pool.query(
      `INSERT INTO interventions (student_id, adviser_id, type, notes) VALUES ($1, $2, 'follow-up', 'Old.')`,
      [student.id, adviser.id],
    );
    expect(await notesOf(await accountFor(student))).toEqual([]);
  });

  it('shows the student only the shared notes, newest first, with no adviser-only fields', async () => {
    await add({ notes: 'First.', visibleToStudent: true });
    await add({ notes: 'For my eyes only.' });
    await add({
      subjectCode: 'CC 316',
      notes: 'Second.',
      visibleToStudent: true,
      followUpDate: '2027-01-08',
    });

    const res = await (await accountFor(student)).get('/api/student/notes');

    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body.notes).toEqual([
      {
        subjectCode: 'CC 316',
        notes: 'Second.',
        followUpDate: '2027-01-08',
        createdAt: expect.any(String),
        author: 'Ana Reyes',
      },
      {
        subjectCode: 'CC 316',
        notes: 'First.',
        followUpDate: null,
        createdAt: expect.any(String),
        author: 'Ana Reyes',
      },
    ]);
    expect(JSON.stringify(res.body)).not.toContain('eyes only');
  });

  it("never shows another student's notes", async () => {
    const other = await insertStudent(pool, { sectionId, termId, lastName: 'Cruz' });
    await add({ notes: 'About someone else.', visibleToStudent: true }, other.id);
    expect(await notesOf(await accountFor(student))).toEqual([]);
  });

  it('shows a note written before the admin created the account', async () => {
    await add({ notes: 'Written early.', visibleToStudent: true });
    const admin = await loggedInClient(app, await insertUser(pool, { role: 'admin' }));
    const { rows } = await pool.query('SELECT student_no FROM students WHERE id = $1', [
      student.id,
    ]);
    const created = await admin.post('/api/admin/users', {
      email: 'new.student@school.edu',
      role: 'student',
      studentNo: rows[0].student_no,
    });
    expect(created.status).toBe(201);

    const newStudent = await newClient(app);
    await newStudent.login('new.student@school.edu', created.body.temporaryPassword);
    await newStudent.refreshCsrf();
    const changed = await newStudent.post('/api/auth/change-password', {
      currentPassword: created.body.temporaryPassword,
      newPassword: 'a brand new passphrase 9',
    });
    expect(changed.status).toBe(200);

    expect((await notesOf(newStudent)).map((n) => n.notes)).toEqual(['Written early.']);
  });

  it('keeps showing shared notes after the student is removed from the class', async () => {
    await add({ notes: 'Still yours.', visibleToStudent: true });
    await pool.query('UPDATE students SET section_id = NULL WHERE id = $1', [student.id]);
    expect((await notesOf(await accountFor(student))).map((n) => n.notes)).toEqual([
      'Still yours.',
    ]);
  });

  it('lets the adviser share an old note and hide it again, leaving the status alone', async () => {
    const { id } = await add({ notes: 'Meet on Friday.', status: 'in progress' });
    const me = await accountFor(student);

    const shared = await client.patch(`${url()}/${id}`, { visibleToStudent: true });
    expect(shared.status).toBe(200);
    expect(shared.body.followup).toMatchObject({ visibleToStudent: true, status: 'in progress' });
    expect(await notesOf(me)).toHaveLength(1);

    await client.patch(`${url()}/${id}`, { visibleToStudent: false });
    expect(await notesOf(me)).toEqual([]);

    const done = await client.patch(`${url()}/${id}`, { status: 'done' });
    expect(done.body.followup).toMatchObject({ visibleToStudent: false, status: 'done' });
  });

  it('refuses a change that says nothing', async () => {
    const { id } = await add({ notes: 'Hi.' });
    const res = await client.patch(`${url()}/${id}`, {});
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('status');
  });

  it("will not let another adviser share the first adviser's note", async () => {
    const { id } = await add({ notes: 'Mine.' });
    const second = await insertUser(pool, { role: 'adviser' });
    const secondSection = await insertSection(pool, {
      code: 'BSIT-3B',
      adviserId: second.id,
      termId,
    });
    await pool.query('UPDATE students SET section_id = $1 WHERE id = $2', [
      secondSection,
      student.id,
    ]);
    const other = await loggedInClient(app, second);

    expect((await other.patch(`${url()}/${id}`, { visibleToStudent: true })).status).toBe(404);
    expect((await saved())[0].visible_to_student).toBe(false);
  });

  it('logs that a note was shared without copying the note', async () => {
    await add({ notes: 'Private words.', visibleToStudent: true });
    const { rows } = await pool.query(
      `SELECT details FROM audit_logs WHERE action = 'followup_add'`,
    );
    expect(rows[0].details).toMatchObject({ visibleToStudent: true });
    expect(JSON.stringify(rows[0].details)).not.toContain('Private words');
  });

  it('answers 401 to a visitor, 403 to staff and 404 to an unlinked account', async () => {
    expect((await (await newClient(app)).get('/api/student/notes')).status).toBe(401);
    expect((await client.get('/api/student/notes')).status).toBe(403);
    const unlinked = await loggedInClient(app, await insertUser(pool, { role: 'student' }));
    const res = await unlinked.get('/api/student/notes');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatchObject({ code: 'NOT_LINKED', message: UNLINKED_MESSAGE });
  });
});
