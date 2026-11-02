import { Router } from 'express';
import {
  register,
  login,
  verifyLoginOtp,
  googleLogin,
  getSystemGoogleAccounts,
  sendForgotPasswordOtp,
  verifyForgotPasswordOtp,
  resetPassword,
  getMe,
  updateProfile,
  changeFirstPassword,
} from '../controllers/auth.controller';
import { protect } from '../middleware/auth.middleware';
import { authLimiter, otpLimiter } from '../middleware/rateLimit';

const router = Router();

// System Google accounts discovery
router.get('/system-google-accounts', getSystemGoogleAccounts);

// Standard & OAuth authentication
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/login/verify-otp', otpLimiter, verifyLoginOtp);
router.post('/google', authLimiter, googleLogin);

// First-time password change
router.post('/change-first-password', protect, changeFirstPassword);

// Forgot password OTP flow
router.post('/forgot-password/send-otp', otpLimiter, sendForgotPasswordOtp);
router.post('/forgot-password/verify-otp', otpLimiter, verifyForgotPasswordOtp);
router.post('/forgot-password/reset', otpLimiter, resetPassword);

// Profile
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.post('/update-profile', protect, updateProfile);

export default router;
