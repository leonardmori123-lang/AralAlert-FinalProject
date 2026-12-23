-- The adviser chooses, note by note, whether the student can read it.
-- Notes written before this change were private to their adviser, so they stay private.
ALTER TABLE interventions ADD COLUMN visible_to_student boolean NOT NULL DEFAULT false;
