// Everything under /api/student is for the signed-in student only. The login
// and role check sits here once.

import { Router } from 'express';
import { requireLogin, requireRole } from '../../../auth/guards.js';
import { createStudentNotesRouter } from './notes.js';
import { createStudentStatusRouter } from './status.js';

export function createStudentRouter(deps) {
  const router = Router();
  router.use(requireLogin(deps.users), requireRole('student'));
  router.use(createStudentStatusRouter(deps));
  router.use(createStudentNotesRouter(deps));
  return router;
}
