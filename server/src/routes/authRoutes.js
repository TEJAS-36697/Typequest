import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { computeLevelState } from '../config/gamification.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { ensureUserDailyChallenges } from '../services/gamificationService.js';

const router = express.Router();

const registerSchema = z.object({
  username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  displayName: z.string().trim().min(2).max(40).optional(),
  email: z.string().trim().email(),
  password: z.string().min(6).max(72),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(2), // username or email
  password: z.string().min(1),
});

const AVATAR_COLORS = ['#06b6d4', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#3b82f6'];

async function buildAuthPayload(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      streak: true,
      unlockedMedals: { include: { achievement: true } },
    },
  });
  if (!user) return null;

  const levelState = computeLevelState(user.profile?.totalXp || 0);
  const dailyChallenges = await ensureUserDailyChallenges(user.id);

  return {
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      isGuest: user.isGuest,
      createdAt: user.createdAt,
      profile: user.profile,
      streak: user.streak,
      levelState,
      unlockedMedalsCount: user.unlockedMedals.length,
      dailyChallenges,
    },
  };
}

// Create persistent guest user
router.post('/guest', async (req, res, next) => {
  try {
    const suffix = Math.random().toString(36).slice(2, 7);
    const username = `guest_${suffix}`;
    const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    const user = await prisma.user.create({
      data: {
        username,
        isGuest: true,
        profile: {
          create: {
            displayName: `Guest ${suffix.toUpperCase()}`,
            avatarColor: color,
          },
        },
        streak: {
          create: {
            currentStreak: 0,
            longestStreak: 0,
          },
        },
      },
    });

    const token = signToken(user);
    const payload = await buildAuthPayload(user.id);
    res.status(201).json({ token, ...payload });
  } catch (err) {
    next(err);
  }
});

// Register new account (or upgrade current guest if Bearer token belongs to guest)
router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const normalizedUsername = data.username.toLowerCase();
    const normalizedEmail = data.email.toLowerCase();

    // Check optional guest upgrade
    let guestUserId = null;
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      try {
        const jwt = await import('jsonwebtoken');
        const { env } = await import('../config/env.js');
        const decoded = jwt.default.verify(authHeader.slice(7).trim(), env.jwtSecret);
        const existingCaller = await prisma.user.findUnique({ where: { id: decoded.sub } });
        if (existingCaller?.isGuest) {
          guestUserId = existingCaller.id;
        }
      } catch {
        // Ignore invalid token during register
      }
    }

    const conflictUser = await prisma.user.findFirst({
      where: {
        OR: [{ username: normalizedUsername }, { email: normalizedEmail }],
        NOT: guestUserId ? { id: guestUserId } : undefined,
      },
    });

    if (conflictUser) {
      return res.status(409).json({
        error:
          conflictUser.username === normalizedUsername
            ? 'That username is already taken.'
            : 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const displayName = data.displayName || data.username;

    let user;
    if (guestUserId) {
      user = await prisma.user.update({
        where: { id: guestUserId },
        data: {
          username: normalizedUsername,
          email: normalizedEmail,
          passwordHash,
          isGuest: false,
          profile: {
            update: { displayName },
          },
        },
      });
      await prisma.leaderboardEntry.updateMany({
        where: { userId: guestUserId },
        data: { displayName },
      });
    } else {
      const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
      user = await prisma.user.create({
        data: {
          username: normalizedUsername,
          email: normalizedEmail,
          passwordHash,
          isGuest: false,
          profile: {
            create: {
              displayName,
              avatarColor: color,
            },
          },
          streak: {
            create: {
              currentStreak: 0,
              longestStreak: 0,
            },
          },
        },
      });
    }

    const token = signToken(user);
    const payload = await buildAuthPayload(user.id);
    res.status(201).json({ token, ...payload });
  } catch (err) {
    next(err);
  }
});

// Login
router.post('/login', async (req, res, next) => {
  try {
    const { identifier, password } = loginSchema.parse(req.body);
    const normalized = identifier.toLowerCase();

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username: normalized }, { email: normalized }],
        isGuest: false,
      },
    });

    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    const token = signToken(user);
    const payload = await buildAuthPayload(user.id);
    res.json({ token, ...payload });
  } catch (err) {
    next(err);
  }
});

// Current session user
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const payload = await buildAuthPayload(req.user.id);
    res.json(payload);
  } catch (err) {
    next(err);
  }
});

export default router;
