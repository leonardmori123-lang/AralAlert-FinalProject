import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_MODEL_FILE, ROOT_DIR } from '../../src/paths.js';
import { createTestPool, hasTestDb, resetData } from '../helpers/db.js';
import { insertActiveModel } from '../helpers/model.js';
import { createTestApp, insertUser, loggedInClient, newClient } from '../helpers/app.js';

describe.skipIf(!hasTestDb)('GET /api/model/prototype', () => {
  let pool;
  let app;

  beforeAll(async () => {
    pool = await createTestPool();
  });
  afterAll(async () => {
    await pool.end();
  });
  beforeEach(async () => {
    await resetData(pool);
    app = createTestApp(pool, { loginRateLimit: { limit: 1000 } });
  });

  const asRole = async (role) => loggedInClient(app, await insertUser(pool, { role }));

  it('says the model was trained on computer-generated students, with its version', async () => {
    await insertActiveModel(pool);
    const { rows } = await pool.query('SELECT version FROM model_versions WHERE is_active');
    const version = rows[0].version;
    for (const role of ['adviser', 'admin']) {
      const res = await (await asRole(role)).get('/api/model/prototype');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ synthetic: true, modelVersion: version });
    }
  });

  it('says no when the model was trained on a real class file', async () => {
    const bundle = JSON.parse(await readFile(path.join(ROOT_DIR, DEFAULT_MODEL_FILE), 'utf8'));
    await insertActiveModel(pool, { dataset: { ...bundle.dataset, name: 'cc316-class-2026.csv' } });
    const res = await (await asRole('adviser')).get('/api/model/prototype');
    expect(res.body.synthetic).toBe(false);
  });

  it('answers without a model too', async () => {
    const res = await (await asRole('adviser')).get('/api/model/prototype');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ synthetic: false, modelVersion: null });
  });

  it('is closed to students and to people who are not signed in', async () => {
    await insertActiveModel(pool);
    expect((await (await asRole('student')).get('/api/model/prototype')).status).toBe(403);
    expect((await (await newClient(app)).get('/api/model/prototype')).status).toBe(401);
  });
});
