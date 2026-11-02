import { Router } from 'express';
import {
  getAvailableCoupons,
  validateCoupon,
  getAllCouponsAdmin,
  createCouponAdmin,
  updateCouponAdmin,
  deleteCouponAdmin,
} from '../controllers/coupon.controller';
import { protect, requireAdmin } from '../middleware/auth.middleware';

const router = Router();

// Public / Student endpoints
router.get('/available', getAvailableCoupons);
router.post('/validate', validateCoupon);

// Super Admin endpoints
router.get('/admin', protect, requireAdmin, getAllCouponsAdmin);
router.post('/admin', protect, requireAdmin, createCouponAdmin);
router.put('/admin/:id', protect, requireAdmin, updateCouponAdmin);
router.delete('/admin/:id', protect, requireAdmin, deleteCouponAdmin);

export default router;


