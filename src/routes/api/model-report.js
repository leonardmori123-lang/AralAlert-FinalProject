// What the active model was trained on and how well it did. Read from its row in
// model_versions, so the page always describes the model that scores students.

import { Router } from 'express';
import { SUBJECTS } from '../../ml/subject.js';
import { AppError } from '../../middleware/errors.js';
import { FEATURES } from '../../ml/config.js';

const labelFor = (name) => FEATURES.find((f) => f.name === name)?.label ?? name;

export function createModelReportRouter({ pool }) {
  const router = Router();

  // Whether the active model was trained on computer-generated records. Every page of the
  // adviser and admin sites asks this, so it reads only the dataset name from the stored model.
  router.get('/prototype', async (req, res) => {
    const { rows } = await pool.query(
      "SELECT version, model_json #>> '{dataset,name}' AS dataset_name FROM model_versions WHERE is_active",
    );
    const active = rows[0];
    res.json({
      synthetic: Boolean(active?.dataset_name?.startsWith('synthetic')),
      modelVersion: active?.version ?? null,
    });
  });

  router.get('/report', async (req, res) => {
    const { rows } = await pool.query(
      'SELECT version, algorithm, model_json AS model FROM model_versions WHERE is_active',
    );
    if (!rows[0]) {
      throw new AppError(404, 'NO_ACTIVE_MODEL', 'No AI model is active yet. Run npm run seed.');
    }
    const { version, algorithm, model } = rows[0];
    const { dataset, metrics } = model;

    res.json({
      version,
      algorithm,
      trainedAt: model.trainedAt,
      synthetic: dataset.name.startsWith('synthetic'),
      // The subject this model was trained for, with its grading rules. A model file from
      // before subjects were chosen (version 1) has none.
      subject: model.subject ?? null,
      // Other subjects an adviser can import. This model scores them without being made for them.
      otherSubjects: SUBJECTS.filter((s) => s.code !== model.subject?.code).map((s) => s.code),
      dataset: {
        name: dataset.name,
        rows: dataset.trainRows + dataset.testRows,
        trainRows: dataset.trainRows,
        testRows: dataset.testRows,
        duplicatesRemoved: dataset.duplicatesRemoved,
      },
      labels: model.labels,
      features: FEATURES.map(({ name, label, unit }) => ({ name, label, unit })),
      // Dataset profile (level counts, blanks, duplicates, per-level input stats, grading weights).
      // Older model bundles (before Step 11) have none.
      profile: model.profile ?? null,
      test: metrics.test,
      baseline: {
        algorithm: metrics.baseline.algorithm,
        accuracy: metrics.baseline.test.accuracy,
        macroF1: metrics.baseline.test.macroF1,
        atRiskRecall: metrics.baseline.test.perClass['At-Risk'].recall,
      },
      // Older model bundles (before the three-algorithm comparison) have no comparison list.
      comparison: metrics.comparison
        ? metrics.comparison.map((entry) => ({
            algorithm: entry.algorithm,
            cvMacroF1: entry.cv.macroF1,
            cvStd: entry.cv.std,
            macroF1: entry.test.macroF1,
            accuracy: entry.test.accuracy,
            atRiskRecall: entry.test.perClass['At-Risk'].recall,
          }))
        : null,
      targets: model.targets,
      confusionMatrix: metrics.test.confusionMatrix,
      importance: [...model.featureImportance]
        .sort((a, b) => b.importance - a.importance)
        .map((f) => ({ label: labelFor(f.feature), importance: f.importance })),
    });
  });

  return router;
}
