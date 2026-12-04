export interface UserProfile {
  id: string;
  userId: string;
  displayName: string;
  avatarColor: string;
  theme: 'dark' | 'light';
  preferredCategory: string;
  speechSpeed: number;
  speechVoice: string;
  soundFeedback: boolean;
  liveWpm: boolean;
  strictMode: boolean;
  totalXp: number;
  level: number;
  rankTitle: string;
  totalTests: number;
  totalCorrectChars: number;
  totalErrors: number;
  avgWpm: number;
  highestWpm: number;
  bestAccuracy: number;
  gkCompleted: number;
  newsCompleted: number;
  audioCompleted: number;
}

export interface DailyStreak {
  id: string;
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastPracticeDate: string | null;
  historyJson: string;
}

export interface LevelState {
  level: number;
  rankTitle: string;
  currentLevelXp: number;
  xpForNextLevel: number;
  xpToNextLevel: number;
  progressPercent: number;
  totalXpRequiredForCurrent: number;
}

export interface DailyChallengeDefinition {
  id: string;
  code: string;
  title: string;
  description: string;
  targetType: string;
  targetValue: number;
  xpReward: number;
}

export interface UserDailyChallenge {
  id: string;
  challengeId: string;
  dateKey: string;
  progress: number;
  completed: boolean;
  xpAwarded: boolean;
  completedAt: string | null;
  challenge: DailyChallengeDefinition;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string | null;
  isGuest: boolean;
  createdAt?: string;
  profile: UserProfile;
  streak: DailyStreak;
  levelState: LevelState;
  unlockedMedalsCount?: number;
  dailyChallenges?: UserDailyChallenge[];
}

export interface CategoryInfo {
  id: string;
  label: string;
  type: 'news' | 'gk';
  description: string;
}

export interface NewsStatus {
  provider: string;
  hasApiKey: boolean;
  lastRefreshAt: string | null;
  lastSuccessAt: string | null;
  status: 'live' | 'cached' | 'curated_fallback' | 'error_fallback';
  message: string;
  refreshIntervalMinutes: number;
}

export interface KnowledgeItem {
  id: string;
  category: string;
  title: string;
  content: string;
  shortSentence: string;
  wordList: string[];
  sourceName: string;
  sourceUrl: string | null;
  publishedAt: string | null;
  fetchedAt?: string | null;
  isLiveNews: boolean;
  isCachedNews: boolean;
  isSample: boolean;
  contentOriginLabel: string;
}

export interface ExercisePayload {
  id: string;
  category: string;
  title: string;
  text: string;
  sourceName: string;
  sourceUrl: string | null;
  publishedAt: string | null;
  isLiveNews: boolean;
  isCachedNews: boolean;
  isSample: boolean;
  contentOriginLabel: string;
}

export interface TypingResult {
  id: string;
  mode: string;
  category: string;
  subMode: string | null;
  difficulty: string | null;
  contentId: string | null;
  sourceType: string;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalErrors: number;
  timeTakenSeconds: number;
  completed: boolean;
  xpEarned: number;
  createdAt: string;
}

export interface Achievement {
  id: string;
  code: string;
  title: string;
  description: string;
  icon: string;
  badgeColor: string;
  category: string;
  requirementType: string;
  requirementValue: number;
  xpReward: number;
  sortOrder: number;
  unlocked?: boolean;
  unlockedAt?: string | null;
  currentValue?: number;
  progressPercent?: number;
}

export interface SubmitResultResponse {
  result: TypingResult;
  xp: {
    totalEarned: number;
    breakdown: {
      characterXp: number;
      completionBonus: number;
      accuracyBonus: number;
      timeBonus: number;
      modeBonus: number;
      streakBonus: number;
      dailyChallengeBonusXp: number;
      achievementBonusXp: number;
    };
  };
  levelState: LevelState;
  leveledUp: boolean;
  previousLevel: number;
  newLevel: number;
  newlyUnlockedAchievements: Achievement[];
  completedDailyChallenges: Array<{ code: string; title: string; xpReward: number }>;
  dailyChallenges: UserDailyChallenge[];
  profile: UserProfile;
  streak: DailyStreak;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  isGuest: boolean;
  avatarColor: string;
  displayName: string;
  level: number;
  rankTitle: string;
  xp: number;
  highestWpm: number;
  avgAccuracy: number;
  badgeCount: number;
  isCurrentUser: boolean;
}
