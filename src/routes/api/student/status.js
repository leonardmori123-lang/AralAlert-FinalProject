// GET /api/student/status: what this student may see on "My status".
//
// The student is found by students.user_id = the signed-in account. There is no
// student id in the address, so one student cannot open another. The reply is
// built by studentStatus(), which keeps follow-up notes, vote shares and extra
// adviser fields out.

import { Router } from 'express';
import { AppError } from '../../../middleware/errors.js';
import { SUBJECT, findSubject, modelNote } from '../../../ml/subject.js';
import {
  NOT_IN_CLASS_MESSAGE,
  NO_PREDICTION_MESSAGE,
  UNLINKED_MESSAGE,
  studentStatus,
} from '../../../services/student-advice.js';

const STATUS_SQL = `
  SELECT s.section_id, s.subject_code, p.risk_level, p.top_factors, p.created_at,
         r.attendance_rate, r.prelim_grade, r.midterm_grade, r.quiz_avg, r.activity_avg,
         t.school_year, t.semester
  FROM students s
  LEFT JOIN LATERAL (
    SELECT risk_level, top_factors, record_id, created_at
    FROM predictions
    WHERE student_id = s.id
    ORDER BY created_at DESC, id DESC
    LIMIT 1
  ) p ON true
  LEFT JOIN student_records r ON r.id = p.record_id
  LEFT JOIN sections sec ON sec.id = s.section_id
  LEFT JOIN terms t ON t.id = sec.term_id
  WHERE s.user_id = $1
  ORDER BY s.subject_code`;

export function createStudentStatusRouter({ pool }) {
  const router = Router();

  router.get('/status', async (req, res) => {
    const { rows } = await pool.query(STATUS_SQL, [req.user.id]);
    if (rows.length === 0) throw new AppError(404, 'NOT_LINKED', UNLINKED_MESSAGE);
    // Removed from a class by a re-import: do not keep showing its old estimate.
    const enrolled = rows.filter((r) => r.section_id !== null);
    if (enrolled.length === 0) throw new AppError(404, 'NOT_IN_CLASS', NOT_IN_CLASS_MESSAGE);

    // The subject asked for, else the main one, else the first the student has.
    const row =
      enrolled.find((r) => r.subject_code === req.query.subject) ??
      enrolled.find((r) => r.subject_code === SUBJECT.code) ??
      enrolled[0];
    if (!row.risk_level) throw new AppError(404, 'NO_PREDICTION', NO_PREDICTION_MESSAGE);
    const subject = findSubject(row.subject_code);
    // The main subject first, then the rest by code.
    const subjects = enrolled
      .map((r) => findSubject(r.subject_code))
      .sort((a, b) => Number(b === SUBJECT) - Number(a === SUBJECT))
      .map(({ code, name }) => ({ code, name }));

    res.json({
      subjects,
      modelNote: modelNote(subject.code),
      ...studentStatus({
        subject,
        riskLevel: row.risk_level,
        topFactors: row.top_factors,
        record: row,
        term: row.school_year ? { schoolYear: row.school_year, semester: row.semester } : null,
        scoredAt: row.created_at,
      }),
    });
  });

  return router;
}
