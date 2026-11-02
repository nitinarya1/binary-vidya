import { Router } from 'express';
import {
  issueCertificate,
  getCertificateById,
  getMyCertificates,
} from '../controllers/certificate.controller';

import { protect } from '../middleware/auth.middleware';

const router = Router();

// POST /api/certificates/issue
router.post('/issue', protect, issueCertificate);

// GET /api/certificates/my-certificates
router.get('/my-certificates', protect, getMyCertificates);

// GET /api/certificates/:certificateId
router.get('/:certificateId', getCertificateById);

export default router;
