import { Router } from 'express';
import {
  getLiveSessions,
  createLiveSession,
  deleteLiveSession,
  getSessionDetails,
  endLiveSession,
} from '../controllers/live.controller';

import { protect, requireStaff } from '../middleware/auth.middleware';

const router = Router();

router.get('/sessions', getLiveSessions);
router.post('/sessions', protect, requireStaff, createLiveSession);
router.delete('/sessions/:id', protect, requireStaff, deleteLiveSession);
router.get('/sessions/:id', protect, getSessionDetails);
router.post('/sessions/:id/end', protect, requireStaff, endLiveSession);

export default router;
