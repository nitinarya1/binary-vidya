import { Router } from 'express';
import {
  getMyEnrolledCourses,
  enrollFreeCourse,
  updateLessonProgress,
} from '../controllers/enrollment.controller';

import { protect } from '../middleware/auth.middleware';

const router = Router();

router.use(protect);

// Student Enrolled Learning Dashboard endpoints
router.get('/my-learning', getMyEnrolledCourses);
router.post('/free-enroll', enrollFreeCourse);
router.post('/update-progress', updateLessonProgress);

export default router;
