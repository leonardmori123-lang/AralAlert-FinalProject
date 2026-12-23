-- A student can now take more than one subject. A row in "students" is one student
-- in one subject, so each subject keeps its own class, scores and follow-up notes.
-- Everyone already saved is in CC 316, the only subject until now.
ALTER TABLE students ADD COLUMN subject_code text NOT NULL DEFAULT 'CC 316';

ALTER TABLE students
  DROP CONSTRAINT students_student_no_key,
  ADD CONSTRAINT students_student_no_subject_key UNIQUE (student_no, subject_code);

-- One login covers all of a student's subjects, at most one row for each.
DROP INDEX students_user_id_key;
CREATE UNIQUE INDEX students_user_subject_key ON students (user_id, subject_code)
  WHERE user_id IS NOT NULL;
