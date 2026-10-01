import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.routes';
import courseRoutes from './routes/course.routes';
import paymentRoutes from './routes/payment.routes';
import enrollmentRoutes from './routes/enrollment.routes';
import certificateRoutes from './routes/certificate.routes';
import uploadRoutes from './routes/upload.routes';
import trainingRoutes from './routes/training.routes';
import couponRoutes from './routes/coupon.routes';
import liveRoutes from './routes/live.routes';
import crmRoutes from './routes/crm.routes';
import { capturePublicLead } from './controllers/crm.controller';

export const createApp = (): Application => {
  const app = express();

  // Allowed Origins for binaryvidya.com, Cloudflare Pages, and local dev
  const allowedOrigins = [
    process.env.FRONTEND_URL,
    'https://binaryvidya.com',
    'https://www.binaryvidya.com',
    'https://binary-vidya.pages.dev',
    'https://binaryvidya.vercel.app',
    'http://localhost:3000',
  ].filter(Boolean) as string[];

  // Middleware
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (
          allowedOrigins.includes(origin) ||
          origin.endsWith('binaryvidya.com') ||
          origin.endsWith('.pages.dev')
        ) {
          return callback(null, true);
        }
        return callback(null, true);
      },
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Health Check
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'Binary Vidya Backend',
    });
  });

  // Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/courses', courseRoutes);
  app.use('/api/payment', paymentRoutes);
  app.use('/api/enrollments', enrollmentRoutes);
  app.use('/api/certificates', certificateRoutes);
  app.use('/api/upload', uploadRoutes);
  app.use('/api/training-internship', trainingRoutes);
  app.use('/api/coupons', couponRoutes);
  app.use('/api/live', liveRoutes);

  // CRM (internal sales team)
  app.use('/api/crm', crmRoutes);

  // Public lead capture (unauthenticated)
  app.post('/api/public/leads', capturePublicLead);

  // 404 Handler
  app.use((req: Request, res: Response) => {
    res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
  });

  // Global Error Handler
  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    console.error('[Unhandled Server Error]:', err);
    res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Internal Server Error',
    });
  });

  return app;
};
