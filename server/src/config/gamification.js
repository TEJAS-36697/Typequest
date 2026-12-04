/**
 * Configurable Gamification Rules & Level Progression
 * All XP scoring parameters and rank tiers are centralized here.
 */

export const XP_CONFIG = {
  charsPerXp: 10,                // 1 XP per 10 correctly typed characters
  completionBonusXp: 5,          // +5 XP for completing an exercise
  minCharsForCompletionBonus: 20,// Anti-farming: must type >= 20 correct chars (or be Eyes-Free word mode)
  accuracyAbove95BonusXp: 5,     // +5 XP for > 95% accuracy
  accuracyAbove98BonusXp: 10,    // +10 XP for > 98% accuracy (replaces >95 bonus so total accuracy bonus = 10)
  withinTimeLimitBonusXp: 5,     // +5 XP when completing timed challenge within deadline
  eyesFreeModeBonusXp: 8,        // +8 XP bonus for completing an Eyes-Free audio challenge
  dailyChallengeModeBonusXp: 10, // +10 XP bonus for completing the Daily Challenge exercise
  streakDailyBonusXp: 10,        // +10 XP first test of the day streak bonus
  maxCustomPracticeXpPerTest: 35,// Cap XP per custom practice run to discourage farming
  minAccuracyForBonus: 70,       // Minimum accuracy (%) to earn completion/mode bonuses
};

export const CATEGORIES = [
  { id: 'breaking-news', label: 'Breaking News', type: 'news', description: 'Current major headlines and fast-breaking developments.' },
  { id: 'indian-current-affairs', label: 'Indian Current Affairs', type: 'news', description: 'Policy, economy, infrastructure, and civic updates from India.' },
  { id: 'world-news', label: 'World News', type: 'news', description: 'Global geopolitics, diplomacy, climate summits, and international events.' },
  { id: 'science-tech', label: 'Science and Technology', type: 'gk', description: 'Space exploration, AI, physics breakthroughs, and emerging tech.' },
  { id: 'general-knowledge', label: 'General Knowledge', type: 'gk', description: 'Essential world facts, institutions, economics, and culture.' },
  { id: 'history-geography', label: 'History and Geography', type: 'gk', description: 'Civilizations, landmarks, revolutions, and Earth geography.' },
  { id: 'education', label: 'Education', type: 'gk', description: 'Learning science, pedagogy, academic milestones, and critical thinking.' },
  { id: 'computer-science', label: 'Computer Science', type: 'gk', description: 'Algorithms, operating systems, networks, databases, and software engineering.' },
];

export function getRankTitleForLevel(level) {
  if (level >= 50) return 'Legend';
  if (level >= 30) return 'Master';
  if (level >= 20) return 'Expert';
  if (level >= 10) return 'Professional';
  if (level >= 5) return 'Typist';
  if (level >= 2) return 'Novice';
  return 'Beginner';
}

/**
 * Progressive XP requirement:
 * Level 1 -> 2 requires 100 XP.
 * Each subsequent level increases requirement smoothly:
 * xpForNext(L) = 100 + (L - 1) * 40 + Math.floor(((L - 1) * (L - 2)) * 5)
 */
export function getXpForNextLevel(level) {
  return 100 + (level - 1) * 40 + Math.max(0, (level - 1) * (level - 2) * 5);
}

export function buildLevelTable(maxLevel = 60) {
  const levels = [];
  let cumulative = 0;
  for (let lvl = 1; lvl <= maxLevel; lvl++) {
    const xpForNext = getXpForNextLevel(lvl);
    levels.push({
      level: lvl,
      title: getRankTitleForLevel(lvl),
      xpForNextLevel: xpForNext,
      totalXpRequired: cumulative,
    });
    cumulative += xpForNext;
  }
  return levels;
}

export function computeLevelState(totalXp) {
  let level = 1;
  let remaining = Math.max(0, totalXp);
  let totalRequiredCurrent = 0;

  while (level < 100) {
    const needed = getXpForNextLevel(level);
    if (remaining < needed) {
      return {
        level,
        rankTitle: getRankTitleForLevel(level),
        currentLevelXp: remaining,
        xpForNextLevel: needed,
        xpToNextLevel: needed - remaining,
        progressPercent: Math.min(100, Math.round((remaining / needed) * 100)),
        totalXpRequiredForCurrent: totalRequiredCurrent,
      };
    }
    remaining -= needed;
    totalRequiredCurrent += needed;
    level += 1;
  }

  return {
    level: 100,
    rankTitle: 'Legend',
    currentLevelXp: remaining,
    xpForNextLevel: getXpForNextLevel(100),
    xpToNextLevel: 0,
    progressPercent: 100,
    totalXpRequiredForCurrent: totalRequiredCurrent,
  };
}
