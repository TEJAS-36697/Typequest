import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { processTestCompletion } from '../services/gamificationService.js';

const router = express.Router();

const submitResultSchema = z.object({
  mode: z.enum(['quick', 'sentence', 'paragraph', 'custom', 'daily', 'eyes-free']),
  category: z.string().min(1).max(60),
  subMode: z.string().max(40).optional().nullable(),
  difficulty: z.string().max(40).optional().nullable(),
  contentId: z.string().max(120).optional().nullable(),
  sourceType: z.enum(['live_news', 'cached_news', 'curated', 'custom']).default('curated'),
  wpm: z.number().min(0).max(350),
  rawWpm: z.number().min(0).max(400).optional(),
  accuracy: z.number().min(0).max(100),
  correctChars: z.number().int().min(0).max(50000),
  incorrectChars: z.number().int().min(0).max(50000),
  totalErrors: z.number().int().min(0).max(50000),
  timeTakenSeconds: z.number().min(0.5).max(3600),
  completed: z.boolean().default(true),
  withinTimeLimit: z.boolean().default(false),
});

router.post('/submit', requireAuth, async (req, res, next) => {
  try {
    const data = submitResultSchema.parse(req.body);
    const summary = await processTestCompletion(req.user.id, data);
    res.status(201).json(summary);
  } catch (err) {
    next(err);
  }
});

router.get('/history', requireAuth, async (req, res, next) => {
  try {
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const results = await prisma.typingResult.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    res.json({ results });
  } catch (err) {
    next(err);
  }
});

export default router;
