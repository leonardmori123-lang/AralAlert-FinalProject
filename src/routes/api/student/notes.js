// GET /api/student/notes: the follow-up notes an adviser chose to share with this student.
//
// As on "My status", the student is found by students.user_id = the signed-in account,
// so there is no id in the address. Notes belong to the student's class record, not to
// the account, so a note written before the account was made shows up too.

import { Router } from 'express';
import { AppError } from '../../../middleware/errors.js';
import { UNLINKED_MESSAGE } from '../../../services/student-advice.js';

// Only what the student may read: no status, type or score link.
const NOTES_SQL = `
  SELECT s.subject_code AS "subjectCode", i.notes, to_char(i.follow_up_date, 'YYYY-MM-DD') AS "followUpDate",
         i.created_at AS "createdAt", u.full_name AS author
  FROM interventions i
  JOIN students s ON s.id = i.student_id
  LEFT JOIN users u ON u.id = i.adviser_id
  WHERE s.user_id = $1 AND i.visible_to_student
  ORDER BY i.created_at DESC, i.id DESC`;

export function createStudentNotesRouter({ pool }) {
  const router = Router();

  router.get('/notes', async (req, res) => {
    const linked = await pool.query('SELECT 1 FROM students WHERE user_id = $1', [req.user.id]);
    if (linked.rowCount === 0) throw new AppError(404, 'NOT_LINKED', UNLINKED_MESSAGE);

    const { rows } = await pool.query(NOTES_SQL, [req.user.id]);
    // Private text: the browser must not keep a copy after sign-out.
    res.set('Cache-Control', 'no-store').json({ notes: rows });
  });

  return router;
}
