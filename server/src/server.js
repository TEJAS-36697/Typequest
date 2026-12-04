import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { errorHandler } from './middleware/errorHandler.js';
import { startNewsScheduler } from './services/newsService.js';
import { runSeed } from '../prisma/seed.js';

import authRoutes from './routes/authRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import knowledgeRoutes from './routes/knowledgeRoutes.js';
import typingRoutes from './routes/typingRoutes.js';
import gamificationRoutes from './routes/gamificationRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin: env.clientUrl ? [env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'] : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 240,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// Health Check
app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, service: 'TypeQuest API', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/knowledge', knowledgeRoutes);
app.use('/api/typing', typingRoutes);
app.use('/api/gamification', gamificationRoutes);

// Serve built client in production if present
const clientDistDir = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
}

app.use(errorHandler);

async function bootstrap() {
  try {
    // Ensure seed data exists on first boot
    const levelCount = await prisma.level.count();
    if (levelCount === 0) {
      await runSeed();
    }
    startNewsScheduler();

    app.listen(env.port, () => {
      console.log(`TypeQuest API running at http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start TypeQuest server:', err);
    process.exit(1);
  }
}

bootstrap();
