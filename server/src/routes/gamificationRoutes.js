import express from 'express';
import { prisma } from '../config/prisma.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { ensureUserDailyChallenges } from '../services/gamificationService.js';
import { getIsoWeekKey } from '../../prisma/seed.js';

const router = express.Router();

router.get('/achievements', optionalAuth, async (req, res, next) => {
  try {
    const achievements = await prisma.achievement.findMany({
      orderBy: { sortOrder: 'asc' },
    });

    let profile = null;
    let streak = null;
    const unlockedMap = new Map();

    if (req.user) {
      profile = req.user.profile;
      streak = req.user.streak;
      const unlocked = await prisma.userAchievement.findMany({
        where: { userId: req.user.id },
      });
      for (const u of unlocked) {
        unlockedMap.set(u.achievementId, u.unlockedAt);
      }
    }

    const enriched = achievements.map((ach) => {
      let currentValue = 0;
      if (profile) {
        if (ach.requirementType === 'total_tests') currentValue = profile.totalTests;
        if (ach.requirementType === 'highest_wpm') currentValue = Math.round(profile.highestWpm);
        if (ach.requirementType === 'best_accuracy') currentValue = Math.round(profile.bestAccuracy);
        if (ach.requirementType === 'gk_completed') currentValue = profile.gkCompleted;
        if (ach.requirementType === 'news_completed') currentValue = profile.newsCompleted;
        if (ach.requirementType === 'longest_streak') currentValue = streak?.longestStreak || 0;
        if (ach.requirementType === 'audio_completed') currentValue = profile.audioCompleted;
        if (ach.requirementType === 'level') currentValue = profile.level;
      }

      const unlockedAt = unlockedMap.get(ach.id) || null;
      return {
        ...ach,
        unlocked: Boolean(unlockedAt),
        unlockedAt,
        currentValue: Math.min(currentValue, ach.requirementValue),
        progressPercent: Math.min(100, Math.round((currentValue / ach.requirementValue) * 100)),
      };
    });

    res.json({
      achievements: enriched,
      unlockedCount: enriched.filter((a) => a.unlocked).length,
      totalCount: enriched.length,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/leaderboard', optionalAuth, async (req, res, next) => {
  try {
    const period = req.query.period === 'weekly' ? 'weekly' : 'all_time';
    const periodKey = period === 'weekly' ? getIsoWeekKey() : 'all';

    const entries = await prisma.leaderboardEntry.findMany({
      where: { period, periodKey },
      orderBy: [{ xp: 'desc' }, { highestWpm: 'desc' }],
      take: 50,
      include: {
        user: {
          select: {
            username: true,
            isGuest: true,
            profile: { select: { avatarColor: true } },
          },
        },
      },
    });

    const ranked = entries.map((entry, idx) => ({
      rank: idx + 1,
      userId: entry.userId,
      username: entry.user?.username || 'player',
      isGuest: entry.user?.isGuest || false,
      avatarColor: entry.user?.profile?.avatarColor || '#06b6d4',
      displayName: entry.displayName,
      level: entry.level,
      rankTitle: entry.rankTitle,
      xp: entry.xp,
      highestWpm: entry.highestWpm,
      avgAccuracy: entry.avgAccuracy,
      badgeCount: entry.badgeCount,
      isCurrentUser: req.user ? entry.userId === req.user.id : false,
    }));

    const currentUserRank = req.user
      ? ranked.find((r) => r.userId === req.user.id) || null
      : null;

    res.json({
      period,
      periodKey,
      entries: ranked,
      currentUserRank,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/daily-challenges', requireAuth, async (req, res, next) => {
  try {
    const challenges = await ensureUserDailyChallenges(req.user.id);
    res.json({ dailyChallenges: challenges });
  } catch (err) {
    next(err);
  }
});

router.get('/levels', async (_req, res, next) => {
  try {
    const levels = await prisma.level.findMany({ orderBy: { level: 'asc' } });
    res.json({ levels });
  } catch (err) {
    next(err);
  }
});

export default router;
