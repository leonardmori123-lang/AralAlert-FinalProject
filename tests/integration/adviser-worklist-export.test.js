import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { insertPrediction, insertSection, insertStudent, insertTerm } from '../helpers/adviser.js';
import { createTestPool, hasTestDb, resetData } from '../helpers/db.js';
import { createTestApp, insertUser, loggedInClient, newClient } from '../helpers/app.js';

describe.skipIf(!hasTestDb)('adviser: worklist download', () => {
  let pool;
  let app;
  let adviser;
  let client;
  let termId;
  let sectionId;

  beforeAll(async () => {
    pool = await createTestPool();
  });
  afterAll(async () => {
    await pool.end();
  });
  beforeEach(async () => {
    await resetData(pool);
    app = createTestApp(pool, { loginRateLimit: { limit: 1000 } });
    adviser = await insertUser(pool, { role: 'adviser' });
    client = await loggedInClient(app, adviser);
    termId = await insertTerm(pool);
    sectionId = await insertSection(pool, { code: 'BSIT-3A', adviserId: adviser.id, termId });
  });

  const scored = async (lastName, riskLevel, section = sectionId) =>
    insertPrediction(pool, await insertStudent(pool, { sectionId: section, termId, lastName }), {
      riskLevel,
    });
  const download = (query = '') => client.get(`/api/adviser/worklist.csv${query}`);
  const rows = (res) =>
    res.text
      .replace(/^\uFEFF/, '')
      .trimEnd()
      .split('\r\n')
      .slice(1);

  it('sends the worklist as a CSV file, At-Risk first, named for the subject and the day', async () => {
    await scored('Good', 'Good');
    await scored('AtRisk', 'At-Risk');

    const res = await download();

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^text\/csv; charset=utf-8/);
    expect(res.headers['content-disposition']).toMatch(
      /^attachment; filename="worklist-CC316-\d{4}-\d{2}-\d{2}\.csv"$/,
    );
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.text.startsWith('\uFEFFStudent number,')).toBe(true);
    expect(rows(res).map((row) => row.split(',')[1])).toEqual(['AtRisk', 'Good']);
  });

  it("holds only this adviser's students", async () => {
    await scored('Mine', 'Average');
    const other = await insertUser(pool, { role: 'adviser' });
    const otherSection = await insertSection(pool, {
      code: 'BSIT-3B',
      adviserId: other.id,
      termId,
    });
    await scored('Theirs', 'At-Risk', otherSection);

    const res = await download();

    expect(res.text).toContain('Mine');
    expect(res.text).not.toContain('Theirs');
  });

  it('keeps one section when asked, like the filter on the page', async () => {
    const second = await insertSection(pool, { code: 'BSIT-3B', adviserId: adviser.id, termId });
    await scored('InA', 'Average');
    await scored('InB', 'Average', second);

    expect(rows(await download('?section=BSIT-3B')).map((row) => row.split(',')[1])).toEqual([
      'InB',
    ]);
    expect(rows(await download('?section=NOPE'))).toEqual([]);
    expect(rows(await download())).toHaveLength(2);
  });

  it('turns a student name that looks like a spreadsheet formula into plain text', async () => {
    await scored('=HYPERLINK("http://example.test","click")', 'Average');
    const res = await download();
    expect(res.text).toContain(`"'=HYPERLINK(""http://example.test"",""click"")"`);
  });

  it('writes the audit log with counts, never names', async () => {
    await scored('Cruz', 'Average');
    await download('?section=BSIT-3A');

    const { rows: log } = await pool.query(
      `SELECT * FROM audit_logs WHERE action = 'worklist_export'`,
    );
    expect(log).toHaveLength(1);
    expect(log[0].user_id).toBe(adviser.id);
    expect(log[0].details).toEqual({ students: 1, subject: 'CC 316', section: 'BSIT-3A' });
    expect(JSON.stringify(log[0])).not.toContain('Cruz');
  });

  it('is closed to students and to people who are not signed in', async () => {
    const student = await loggedInClient(app, await insertUser(pool, { role: 'student' }));
    expect((await student.get('/api/adviser/worklist.csv')).status).toBe(403);
    expect((await (await newClient(app)).get('/api/adviser/worklist.csv')).status).toBe(401);
  });
});
