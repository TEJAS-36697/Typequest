import bcrypt from 'bcryptjs';
import { prisma } from '../src/config/prisma.js';
import { buildLevelTable, computeLevelState } from '../src/config/gamification.js';
import {
  ACHIEVEMENTS_SEED,
  DAILY_CHALLENGES_SEED,
  DEMO_USERS_SEED,
  KNOWLEDGE_SEED,
} from './seedData.js';

export function getIsoWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export async function runSeed() {
  console.log('Seeding TypeQuest database...');

  // 1. Seed Levels
  const levels = buildLevelTable(60);
  for (const lvl of levels) {
    await prisma.level.upsert({
      where: { level: lvl.level },
      update: {
        title: lvl.title,
        xpForNextLevel: lvl.xpForNextLevel,
        totalXpRequired: lvl.totalXpRequired,
      },
      create: lvl,
    });
  }

  // 2. Seed Achievements
  const achievementsMap = new Map();
  for (const ach of ACHIEVEMENTS_SEED) {
    const record = await prisma.achievement.upsert({
      where: { code: ach.code },
      update: ach,
      create: ach,
    });
    achievementsMap.set(ach.code, record);
  }

  // 3. Seed Daily Challenges
  for (const ch of DAILY_CHALLENGES_SEED) {
    await prisma.dailyChallenge.upsert({
      where: { code: ch.code },
      update: ch,
      create: ch,
    });
  }

  // 4. Seed Knowledge Items (idempotent by title + category)
  const existingKnowledgeCount = await prisma.knowledgeItem.count();
  if (existingKnowledgeCount === 0) {
    await prisma.knowledgeItem.createMany({
      data: KNOWLEDGE_SEED,
    });
  }

  // 5. Seed Demo Users for Leaderboard & Sample Testing
  const demoPasswordHash = await bcrypt.hash('TypeQuest123!', 10);
  const weekKey = getIsoWeekKey();
  const todayStr = new Date().toISOString().slice(0, 10);

  for (const demo of DEMO_USERS_SEED) {
    const existing = await prisma.user.findUnique({ where: { username: demo.username } });
    if (existing) continue;

    const lvlState = computeLevelState(demo.totalXp);
    const user = await prisma.user.create({
      data: {
        username: demo.username,
        email: `${demo.username}@demo.typequest.local`,
        passwordHash: demoPasswordHash,
        isGuest: false,
        profile: {
          create: {
            displayName: demo.displayName,
            avatarColor: demo.avatarColor,
            preferredCategory: demo.preferredCategory,
            totalXp: demo.totalXp,
            level: lvlState.level,
            rankTitle: lvlState.rankTitle,
            totalTests: demo.totalTests,
            totalCorrectChars: demo.totalTests * 180,
            totalErrors: demo.totalTests * 4,
            avgWpm: demo.avgWpm,
            highestWpm: demo.highestWpm,
            bestAccuracy: demo.bestAccuracy,
            gkCompleted: demo.gkCompleted,
            newsCompleted: demo.newsCompleted,
            audioCompleted: demo.audioCompleted,
          },
        },
        streak: {
          create: {
            currentStreak: demo.currentStreak,
            longestStreak: demo.longestStreak,
            lastPracticeDate: todayStr,
            historyJson: JSON.stringify([todayStr]),
          },
        },
      },
    });

    // Unlock qualifying achievements for demo user
    const unlockedIds = [];
    for (const ach of ACHIEVEMENTS_SEED) {
      let qualifies = false;
      if (ach.requirementType === 'total_tests' && demo.totalTests >= ach.requirementValue) qualifies = true;
      if (ach.requirementType === 'highest_wpm' && demo.highestWpm >= ach.requirementValue) qualifies = true;
      if (ach.requirementType === 'best_accuracy' && demo.bestAccuracy >= ach.requirementValue) qualifies = true;
      if (ach.requirementType === 'gk_completed' && demo.gkCompleted >= ach.requirementValue) qualifies = true;
      if (ach.requirementType === 'news_completed' && demo.newsCompleted >= ach.requirementValue) qualifies = true;
      if (ach.requirementType === 'longest_streak' && demo.longestStreak >= ach.requirementValue) qualifies = true;
      if (ach.requirementType === 'audio_completed' && demo.audioCompleted >= ach.requirementValue) qualifies = true;
      if (ach.requirementType === 'level' && lvlState.level >= ach.requirementValue) qualifies = true;

      if (qualifies && achievementsMap.has(ach.code)) {
        unlockedIds.push(achievementsMap.get(ach.code).id);
      }
    }

    for (const achievementId of unlockedIds) {
      await prisma.userAchievement.create({
        data: { userId: user.id, achievementId },
      });
    }

    // Create Leaderboard entries (all_time + weekly)
    await prisma.leaderboardEntry.createMany({
      data: [
        {
          userId: user.id,
          period: 'all_time',
          periodKey: 'all',
          displayName: demo.displayName,
          level: lvlState.level,
          rankTitle: lvlState.rankTitle,
          xp: demo.totalXp,
          highestWpm: demo.highestWpm,
          avgAccuracy: demo.bestAccuracy,
          badgeCount: unlockedIds.length,
        },
        {
          userId: user.id,
          period: 'weekly',
          periodKey: weekKey,
          displayName: demo.displayName,
          level: lvlState.level,
          rankTitle: lvlState.rankTitle,
          xp: demo.weeklyXp,
          highestWpm: demo.highestWpm,
          avgAccuracy: demo.bestAccuracy,
          badgeCount: unlockedIds.length,
        },
      ],
    });
  }

  console.log('TypeQuest database seeded successfully.');
}

// Run when invoked directly via `node prisma/seed.js`
const isDirectRun = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isDirectRun) {
  runSeed()
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
