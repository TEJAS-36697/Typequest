import { prisma } from '../config/prisma.js';
import {
  XP_CONFIG,
  computeLevelState,
  getRankTitleForLevel,
} from '../config/gamification.js';
import { getIsoWeekKey } from '../../prisma/seed.js';

const NEWS_CATEGORY_SET = new Set(['breaking-news', 'indian-current-affairs', 'world-news']);

function getTodayDateKey() {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayDateKey() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Calculates XP earned for a typing test with anti-farming protections.
 */
export function calculateTestXp({
  mode,
  difficulty,
  correctChars,
  accuracy,
  completed,
  timeTakenSeconds,
  isFirstTestToday,
  withinTimeLimit,
}) {
  const safeCorrect = Math.max(0, Math.floor(correctChars));
  const safeAccuracy = Math.max(0, Math.min(100, Number(accuracy) || 0));

  // 1 XP per 10 correctly typed characters
  const characterXp = Math.floor(safeCorrect / XP_CONFIG.charsPerXp);

  // Anti-farming: require sufficient length unless it is Eyes-Free word challenge
  const qualifiesForCompletionBonus =
    completed &&
    (safeCorrect >= XP_CONFIG.minCharsForCompletionBonus ||
      (mode === 'eyes-free' && difficulty === 'word' && safeCorrect >= 4));

  const qualifiesQuality = safeAccuracy >= XP_CONFIG.minAccuracyForBonus;

  const completionBonus = qualifiesForCompletionBonus ? XP_CONFIG.completionBonusXp : 0;

  let accuracyBonus = 0;
  if (qualifiesForCompletionBonus) {
    if (safeAccuracy > 98) {
      accuracyBonus = XP_CONFIG.accuracyAbove98BonusXp;
    } else if (safeAccuracy > 95) {
      accuracyBonus = XP_CONFIG.accuracyAbove95BonusXp;
    }
  }

  const timeBonus =
    qualifiesForCompletionBonus && qualifiesQuality && withinTimeLimit && timeTakenSeconds > 0
      ? XP_CONFIG.withinTimeLimitBonusXp
      : 0;

  const modeBonus =
    qualifiesForCompletionBonus && qualifiesQuality
      ? mode === 'eyes-free'
        ? XP_CONFIG.eyesFreeModeBonusXp
        : mode === 'daily'
        ? XP_CONFIG.dailyChallengeModeBonusXp
        : 0
      : 0;

  const streakBonus =
    qualifiesForCompletionBonus && isFirstTestToday ? XP_CONFIG.streakDailyBonusXp : 0;

  let subtotal = characterXp + completionBonus + accuracyBonus + timeBonus + modeBonus + streakBonus;

  // Cap XP for custom practice runs to prevent farming with repeated/short pasted strings
  if (mode === 'custom') {
    subtotal = Math.min(subtotal, XP_CONFIG.maxCustomPracticeXpPerTest);
  }

  return {
    totalTestXp: subtotal,
    breakdown: {
      characterXp,
      completionBonus,
      accuracyBonus,
      timeBonus,
      modeBonus,
      streakBonus,
    },
  };
}

export async function ensureUserDailyChallenges(userId, dateKey = getTodayDateKey()) {
  const definitions = await prisma.dailyChallenge.findMany();
  const existing = await prisma.userDailyChallenge.findMany({
    where: { userId, dateKey },
    include: { challenge: true },
  });

  const existingIds = new Set(existing.map((e) => e.challengeId));
  for (const def of definitions) {
    if (!existingIds.has(def.id)) {
      await prisma.userDailyChallenge.create({
        data: {
          userId,
          challengeId: def.id,
          dateKey,
          progress: 0,
          completed: false,
          xpAwarded: false,
        },
      });
    }
  }

  return prisma.userDailyChallenge.findMany({
    where: { userId, dateKey },
    include: { challenge: true },
    orderBy: { challenge: { xpReward: 'asc' } },
  });
}

export async function processTestCompletion(userId, payload) {
  const {
    mode,
    category,
    subMode,
    difficulty,
    contentId,
    sourceType,
    wpm,
    rawWpm,
    accuracy,
    correctChars,
    incorrectChars,
    totalErrors,
    timeTakenSeconds,
    completed = true,
    withinTimeLimit = false,
  } = payload;

  const todayKey = getTodayDateKey();
  const yesterdayKey = getYesterdayDateKey();
  const weekKey = getIsoWeekKey();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true, streak: true },
  });
  if (!user || !user.profile) {
    throw new Error('User profile not found');
  }

  const profile = user.profile;
  const streak = user.streak;

  // Determine streak update
  const isFirstTestToday = !streak?.lastPracticeDate || streak.lastPracticeDate !== todayKey;
  let newCurrentStreak = streak?.currentStreak || 0;
  let newLongestStreak = streak?.longestStreak || 0;
  let historyDates = [];
  try {
    historyDates = JSON.parse(streak?.historyJson || '[]');
  } catch {
    historyDates = [];
  }

  if (isFirstTestToday) {
    if (streak?.lastPracticeDate === yesterdayKey) {
      newCurrentStreak += 1;
    } else {
      newCurrentStreak = 1;
    }
    newLongestStreak = Math.max(newLongestStreak, newCurrentStreak);
    if (!historyDates.includes(todayKey)) {
      historyDates.push(todayKey);
      if (historyDates.length > 60) historyDates = historyDates.slice(-60);
    }
  }

  // 1. Compute base test XP
  const xpCalc = calculateTestXp({
    mode,
    difficulty,
    correctChars,
    accuracy,
    completed,
    timeTakenSeconds,
    isFirstTestToday,
    withinTimeLimit,
  });

  // 2. Update Daily Challenges & gather newly earned daily challenge bonus XP
  const userChallenges = await ensureUserDailyChallenges(userId, todayKey);
  let dailyChallengeBonusXp = 0;
  const completedDailyChallenges = [];

  for (const uc of userChallenges) {
    if (uc.completed && uc.xpAwarded) continue;

    let nextProgress = uc.progress;
    const type = uc.challenge.targetType;
    if (type === 'daily_tests' && completed) {
      nextProgress += 1;
    } else if (type === 'daily_accuracy_95' && completed && accuracy >= 95 && correctChars >= 20) {
      nextProgress = 1;
    } else if (type === 'daily_correct_chars') {
      nextProgress += Math.max(0, Math.floor(correctChars));
    } else if (type === 'daily_audio_tests' && mode === 'eyes-free' && completed) {
      nextProgress += 1;
    }

    const nowCompleted = nextProgress >= uc.challenge.targetValue;
    const awardNow = nowCompleted && !uc.xpAwarded;

    if (awardNow) {
      dailyChallengeBonusXp += uc.challenge.xpReward;
      completedDailyChallenges.push({
        code: uc.challenge.code,
        title: uc.challenge.title,
        xpReward: uc.challenge.xpReward,
      });
    }

    await prisma.userDailyChallenge.update({
      where: { id: uc.id },
      data: {
        progress: Math.min(nextProgress, uc.challenge.targetValue),
        completed: nowCompleted,
        xpAwarded: uc.xpAwarded || awardNow,
        completedAt: nowCompleted && !uc.completedAt ? new Date() : uc.completedAt,
      },
    });
  }

  // 3. Calculate updated profile aggregates before checking achievements
  const prevTests = profile.totalTests;
  const nextTotalTests = prevTests + 1;
  const nextTotalCorrectChars = profile.totalCorrectChars + Math.max(0, Math.floor(correctChars));
  const nextTotalErrors = profile.totalErrors + Math.max(0, Math.floor(totalErrors));
  const nextAvgWpm = Number(
    ((profile.avgWpm * prevTests + wpm) / nextTotalTests).toFixed(1)
  );
  const nextHighestWpm = Math.max(profile.highestWpm, wpm);
  const nextBestAccuracy = Math.max(profile.bestAccuracy, accuracy);

  const isNews = NEWS_CATEGORY_SET.has(category) || sourceType === 'live_news' || sourceType === 'cached_news';
  const isGk = mode !== 'custom' && mode !== 'eyes-free' && !isNews;
  const isAudio = mode === 'eyes-free';

  const nextGkCompleted = profile.gkCompleted + (isGk && completed ? 1 : 0);
  const nextNewsCompleted = profile.newsCompleted + (isNews && completed ? 1 : 0);
  const nextAudioCompleted = profile.audioCompleted + (isAudio && completed ? 1 : 0);

  // Preliminary XP & level (to check level-based achievements too)
  const prelimTotalXp = profile.totalXp + xpCalc.totalTestXp + dailyChallengeBonusXp;
  const prelimLevelState = computeLevelState(prelimTotalXp);

  // 4. Evaluate Achievements
  const allAchievements = await prisma.achievement.findMany({ orderBy: { sortOrder: 'asc' } });
  const existingUnlocked = await prisma.userAchievement.findMany({
    where: { userId },
    select: { achievementId: true },
  });
  const unlockedSet = new Set(existingUnlocked.map((u) => u.achievementId));

  let achievementBonusXp = 0;
  const newlyUnlockedAchievements = [];

  for (const ach of allAchievements) {
    if (unlockedSet.has(ach.id)) continue;

    let currentVal = 0;
    if (ach.requirementType === 'total_tests') currentVal = nextTotalTests;
    if (ach.requirementType === 'highest_wpm') currentVal = nextHighestWpm;
    if (ach.requirementType === 'best_accuracy') currentVal = nextBestAccuracy;
    if (ach.requirementType === 'gk_completed') currentVal = nextGkCompleted;
    if (ach.requirementType === 'news_completed') currentVal = nextNewsCompleted;
    if (ach.requirementType === 'longest_streak') currentVal = newLongestStreak;
    if (ach.requirementType === 'audio_completed') currentVal = nextAudioCompleted;
    if (ach.requirementType === 'level') currentVal = prelimLevelState.level;

    if (currentVal >= ach.requirementValue) {
      await prisma.userAchievement.create({
        data: { userId, achievementId: ach.id },
      });
      achievementBonusXp += ach.xpReward;
      newlyUnlockedAchievements.push(ach);
    }
  }

  const grandTotalXpEarned = xpCalc.totalTestXp + dailyChallengeBonusXp + achievementBonusXp;
  const finalTotalXp = profile.totalXp + grandTotalXpEarned;
  const previousLevel = profile.level;
  const finalLevelState = computeLevelState(finalTotalXp);
  const leveledUp = finalLevelState.level > previousLevel;

  // 5. Save TypingResult
  const savedResult = await prisma.typingResult.create({
    data: {
      userId,
      mode,
      category,
      subMode: subMode || null,
      difficulty: difficulty || null,
      contentId: contentId || null,
      sourceType: sourceType || 'curated',
      wpm: Number(wpm.toFixed(1)),
      rawWpm: Number((rawWpm ?? wpm).toFixed(1)),
      accuracy: Number(accuracy.toFixed(1)),
      correctChars: Math.max(0, Math.floor(correctChars)),
      incorrectChars: Math.max(0, Math.floor(incorrectChars)),
      totalErrors: Math.max(0, Math.floor(totalErrors)),
      timeTakenSeconds: Number(timeTakenSeconds.toFixed(1)),
      completed: Boolean(completed),
      xpEarned: grandTotalXpEarned,
    },
  });

  // 6. Record XP History
  if (grandTotalXpEarned > 0) {
    await prisma.xpHistory.create({
      data: {
        userId,
        amount: grandTotalXpEarned,
        reason: `${mode} practice (${category})`,
        breakdownJson: JSON.stringify({
          ...xpCalc.breakdown,
          dailyChallengeBonusXp,
          achievementBonusXp,
        }),
        typingResultId: savedResult.id,
      },
    });
  }

  // 7. Update UserProfile & DailyStreak
  const updatedProfile = await prisma.userProfile.update({
    where: { userId },
    data: {
      totalXp: finalTotalXp,
      level: finalLevelState.level,
      rankTitle: getRankTitleForLevel(finalLevelState.level),
      totalTests: nextTotalTests,
      totalCorrectChars: nextTotalCorrectChars,
      totalErrors: nextTotalErrors,
      avgWpm: nextAvgWpm,
      highestWpm: Number(nextHighestWpm.toFixed(1)),
      bestAccuracy: Number(nextBestAccuracy.toFixed(1)),
      gkCompleted: nextGkCompleted,
      newsCompleted: nextNewsCompleted,
      audioCompleted: nextAudioCompleted,
    },
  });

  const updatedStreak = await prisma.dailyStreak.upsert({
    where: { userId },
    update: {
      currentStreak: newCurrentStreak,
      longestStreak: newLongestStreak,
      lastPracticeDate: todayKey,
      historyJson: JSON.stringify(historyDates),
    },
    create: {
      userId,
      currentStreak: newCurrentStreak,
      longestStreak: newLongestStreak,
      lastPracticeDate: todayKey,
      historyJson: JSON.stringify(historyDates),
    },
  });

  // 8. Update Leaderboard entries (all_time & weekly)
  const totalBadges = unlockedSet.size + newlyUnlockedAchievements.length;

  await prisma.leaderboardEntry.upsert({
    where: {
      userId_period_periodKey: { userId, period: 'all_time', periodKey: 'all' },
    },
    update: {
      displayName: updatedProfile.displayName,
      level: updatedProfile.level,
      rankTitle: updatedProfile.rankTitle,
      xp: updatedProfile.totalXp,
      highestWpm: updatedProfile.highestWpm,
      avgAccuracy: updatedProfile.bestAccuracy,
      badgeCount: totalBadges,
    },
    create: {
      userId,
      period: 'all_time',
      periodKey: 'all',
      displayName: updatedProfile.displayName,
      level: updatedProfile.level,
      rankTitle: updatedProfile.rankTitle,
      xp: updatedProfile.totalXp,
      highestWpm: updatedProfile.highestWpm,
      avgAccuracy: updatedProfile.bestAccuracy,
      badgeCount: totalBadges,
    },
  });

  const existingWeekly = await prisma.leaderboardEntry.findUnique({
    where: {
      userId_period_periodKey: { userId, period: 'weekly', periodKey: weekKey },
    },
  });

  await prisma.leaderboardEntry.upsert({
    where: {
      userId_period_periodKey: { userId, period: 'weekly', periodKey: weekKey },
    },
    update: {
      displayName: updatedProfile.displayName,
      level: updatedProfile.level,
      rankTitle: updatedProfile.rankTitle,
      xp: (existingWeekly?.xp || 0) + grandTotalXpEarned,
      highestWpm: updatedProfile.highestWpm,
      avgAccuracy: updatedProfile.bestAccuracy,
      badgeCount: totalBadges,
    },
    create: {
      userId,
      period: 'weekly',
      periodKey: weekKey,
      displayName: updatedProfile.displayName,
      level: updatedProfile.level,
      rankTitle: updatedProfile.rankTitle,
      xp: grandTotalXpEarned,
      highestWpm: updatedProfile.highestWpm,
      avgAccuracy: updatedProfile.bestAccuracy,
      badgeCount: totalBadges,
    },
  });

  const refreshedDailyChallenges = await ensureUserDailyChallenges(userId, todayKey);

  return {
    result: savedResult,
    xp: {
      totalEarned: grandTotalXpEarned,
      breakdown: {
        ...xpCalc.breakdown,
        dailyChallengeBonusXp,
        achievementBonusXp,
      },
    },
    levelState: finalLevelState,
    leveledUp,
    previousLevel,
    newLevel: finalLevelState.level,
    newlyUnlockedAchievements,
    completedDailyChallenges,
    dailyChallenges: refreshedDailyChallenges,
    profile: updatedProfile,
    streak: updatedStreak,
  };
}
