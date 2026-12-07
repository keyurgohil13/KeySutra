const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const multer = require('multer');

const employeeRouter = require('./routes/employee');
const adminRouter = require('./routes/admin');
const projectRouter = require('./routes/project');
const taskRouter = require('./routes/task');
const teamRouter = require('./routes/team');
const analyticsRouter = require('./routes/analytics');
const notificationRouter = require('./routes/notification');
const settingsRouter = require('./routes/settings');
const userRouter = require('./routes/user');

const FALLBACK_QUOTES = [
  {
    q: 'Productivity is never an accident. It is always the result of a commitment to excellence, intelligent planning, and focused effort.',
    a: 'Paul J. Meyer',
  },
  {
    q: 'Plans are nothing; planning is everything.',
    a: 'Dwight D. Eisenhower',
  },
  {
    q: 'Focus on being productive instead of busy.',
    a: 'Tim Ferriss',
  },
];

const parseCorsOrigins = () => {
  const raw = process.env.CORS_ORIGINS;
  if (!raw || raw.trim() === '*') return '*';
  return raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
};

const createApp = () => {
  const app = express();
  const corsOrigins = parseCorsOrigins();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: corsOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many authentication attempts. Please try again later.',
    },
  });

  app.use('/api/v1/loginEmployee', authLimiter);
  app.use('/api/v1/loginAdmin', authLimiter);
  app.use('/api/v1/createEmployee', authLimiter);
  app.use('/api/v1/createAdmin', authLimiter);

  app.use(
    '/api/v1',
    employeeRouter,
    adminRouter,
    projectRouter,
    taskRouter,
    teamRouter,
    analyticsRouter,
    notificationRouter,
    settingsRouter,
    userRouter
  );

  app.get('/api/v1/health', (_req, res) => {
    res.status(200).json({
      success: true,
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/v1/quote', async (_req, res) => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const response = await fetch('https://zenquotes.io/api/random', {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!response.ok) throw new Error('Quote API unavailable');
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0 && data[0]?.q) {
        return res.json(data);
      }
      throw new Error('Unexpected quote payload');
    } catch {
      const fallback =
        FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)];
      return res.json([fallback]);
    }
  });

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      service: 'KeySutra Task Management API',
      version: '1.0.0',
    });
  });

  // Centralized error handler (including multer upload errors)
  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'File size exceeds the 10 MB limit.',
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }
    if (err) {
      return res.status(err.status || 400).json({
        success: false,
        message: err.message || 'Request failed',
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  });

  return { app, corsOrigins };
};

module.exports = { createApp, parseCorsOrigins };
