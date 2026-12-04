import express from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { CATEGORIES, computeLevelState } from '../config/gamification.js';
import { requireAuth } from '../middleware/auth.js';
import { ensureUserDailyChallenges } from '../services/gamificationService.js';

const router = express.Router();

const updateSettingsSchema = z.object({
  displayName: z.string().trim().min(2).max(40).optional(),
  username: z
    .string()
    .trim()
    .min(3)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores')
    .optional(),
  avatarColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  theme: z.enum(['dark', 'light']).optional(),
  preferredCategory: z.enum(CATEGORIES.map((c) => c.id)).optional(),
  speechSpeed: z.number().min(0.5).max(2.0).optional(),
  speechVoice: z.string().max(120).optional(),
  soundFeedback: z.boolean().optional(),
  liveWpm: z.boolean().optional(),
  strictMode: z.boolean().optional(),
});

router.get('/dashboard', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const [profile, streak, recentResults, dailyChallenges, unlockedMedals, allAchievements, xpHistory] =
      await Promise.all([
        prisma.userProfile.findUnique({ where: { userId } }),
        prisma.dailyStreak.findUnique({ where: { userId } }),
        prisma.typingResult.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: 10,
        }),
        ensureUserDailyChallenges(userId),
        prisma.userAchievement.findMany({
          where: { userId },
          include: { achievement: true },
          orderBy: { unlockedAt: 'desc' },
        }),
        prisma.achievement.findMany({ orderBy: { sortOrder: 'asc' } }),
        prisma.xpHistory.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: 8,
        }),
      ]);

    const levelState = computeLevelState(profile?.totalXp || 0);

    res.json({
      profile,
      streak,
      levelState,
      recentResults,
      dailyChallenges,
      unlockedMedals: unlockedMedals.map((u) => ({ ...u.achievement, unlockedAt: u.unlockedAt })),
      totalMedalsCount: allAchievements.length,
      xpHistory,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/settings', requireAuth, async (req, res, next) => {
  try {
    const data = updateSettingsSchema.parse(req.body);
    const userId = req.user.id;

    if (data.username) {
      const normalized = data.username.toLowerCase();
      const conflict = await prisma.user.findFirst({
        where: { username: normalized, NOT: { id: userId } },
      });
      if (conflict) {
        return res.status(409).json({ error: 'Username is already taken.' });
      }
      await prisma.user.update({
        where: { id: userId },
        data: { username: normalized },
      });
    }

    const { username: _u, ...profileFields } = data;
    const updatedProfile = await prisma.userProfile.update({
      where: { userId },
      data: profileFields,
    });

    if (data.displayName) {
      await prisma.leaderboardEntry.updateMany({
        where: { userId },
        data: { displayName: data.displayName },
      });
    }

    const updatedUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true, streak: true },
    });

    res.json({
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        email: updatedUser.email,
        isGuest: updatedUser.isGuest,
        profile: updatedProfile,
        streak: updatedUser.streak,
        levelState: computeLevelState(updatedProfile.totalXp),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
