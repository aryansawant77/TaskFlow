import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import corsOptions from './config/cors.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import notFound from './middleware/notFound.js';
import errorMiddleware from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import userRoutes from './routes/userRoutes.js';

const app = express();

// 1. Disable X-Powered-By header
app.disable('x-powered-by');

// 2. Security HTTP headers via Helmet
app.use(helmet());

// 3. Cross-Origin Resource Sharing (supports credentials & preflight)
app.use(cors(corsOptions));

// 4. Body & cookie parsers (100kb payload limits)
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(cookieParser());

// 5. Health-check endpoint (kept exempt from API rate limiting for monitoring)
app.get('/api/health', (_req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;

  if (!isDbConnected) {
    return res.status(503).json({
      success: false,
      message: 'Database connection unavailable',
      database: 'Disconnected',
    });
  }

  return res.status(200).json({
    success: true,
    message: 'TaskFlow API is running successfully',
    database: 'Connected',
  });
});

// 6. General API rate limiter (300 requests / 15 min per IP)
app.use('/api', generalLimiter);

// 7. API route mounting
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/users', userRoutes);

// 8. 404 Not Found handler for undefined routes
app.use(notFound);

// 9. Centralized global error-handling middleware (must be registered last)
app.use(errorMiddleware);

export default app;
