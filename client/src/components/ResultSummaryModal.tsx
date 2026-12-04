import React from 'react';
import { motion } from 'framer-motion';
import {
  Trophy,
  Zap,
  Target,
  Clock,
  AlertCircle,
  Sparkles,
  RotateCcw,
  ArrowRight,
  Award,
  CheckCircle2,
} from 'lucide-react';
import type { SubmitResultResponse } from '../types';
import { AchievementBadge } from './AchievementBadge';

interface ResultSummaryModalProps {
  summary: SubmitResultResponse;
  onRetry: () => void;
  onNext: () => void;
  nextLabel?: string;
}

export function ResultSummaryModal({
  summary,
  onRetry,
  onNext,
  nextLabel = 'Next Exercise',
}: ResultSummaryModalProps) {
  const { result, xp, levelState, leveledUp, previousLevel, newLevel, newlyUnlockedAchievements, completedDailyChallenges } =
    summary;

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      aria-label="Typing Exercise Results"
      className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-6 sm:p-8 shadow-2xl space-y-6"
    >
      {/* Level Up Banner */}
      {leveledUp && (
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-cyan-500/20 to-violet-500/20 border border-amber-400/40 p-4 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Sparkles className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Level Up!
              </p>
              <p className="text-base font-extrabold">
                Level {previousLevel} → Level {newLevel} ({levelState.rankTitle})
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold">
            New Rank Progress
          </span>
        </motion.div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-500">
            <Trophy className="w-4 h-4" aria-hidden="true" />
            Exercise Complete
          </span>
          <h2 className="text-2xl font-extrabold mt-1">Performance Breakdown</h2>
        </div>

        <div className="px-4 py-2 rounded-2xl bg-gradient-to-r from-cyan-500/15 to-violet-500/15 border border-cyan-500/30 text-right">
          <span className="text-xs text-slate-500 dark:text-slate-400 block">Total XP Earned</span>
          <span className="text-2xl font-extrabold text-cyan-500">+{xp.totalEarned} XP</span>
        </div>
      </div>

      {/* Primary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Zap className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
            <span>Net WPM</span>
          </div>
          <p className="text-3xl font-extrabold mt-1 text-cyan-500 font-mono">{result.wpm}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Raw: {result.rawWpm} WPM</p>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Target className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            <span>Accuracy</span>
          </div>
          <p className="text-3xl font-extrabold mt-1 text-emerald-500 font-mono">{result.accuracy}%</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Standard 5-char WPM</p>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="w-3.5 h-3.5 text-violet-400" aria-hidden="true" />
            <span>Correct Chars</span>
          </div>
          <p className="text-3xl font-extrabold mt-1 font-mono">{result.correctChars}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Incorrect: {result.incorrectChars}</p>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <AlertCircle className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
            <span>Total Errors</span>
          </div>
          <p className="text-3xl font-extrabold mt-1 text-rose-500 font-mono">{result.totalErrors}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Keystroke misses</p>
        </div>

        <div className="col-span-2 lg:col-span-1 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Clock className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>Time Taken</span>
          </div>
          <p className="text-3xl font-extrabold mt-1 font-mono">{result.timeTakenSeconds}s</p>
          <p className="text-[11px] text-slate-500 mt-0.5 capitalize">{result.mode} mode</p>
        </div>
      </div>

      {/* XP Breakdown & Level Progress */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/70 dark:bg-slate-900/40">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
            XP Reward Breakdown
          </h3>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span>Correct Characters ({result.correctChars} chars)</span>
              <span className="font-mono font-semibold text-cyan-500">+{xp.breakdown.characterXp} XP</span>
            </div>
            <div className="flex justify-between">
              <span>Exercise Completion Bonus</span>
              <span className="font-mono font-semibold text-cyan-500">+{xp.breakdown.completionBonus} XP</span>
            </div>
            <div className="flex justify-between">
              <span>Accuracy Bonus ({result.accuracy}%)</span>
              <span className="font-mono font-semibold text-emerald-500">+{xp.breakdown.accuracyBonus} XP</span>
            </div>
            {xp.breakdown.modeBonus > 0 && (
              <div className="flex justify-between">
                <span>Mode Bonus ({result.mode})</span>
                <span className="font-mono font-semibold text-violet-400">+{xp.breakdown.modeBonus} XP</span>
              </div>
            )}
            {xp.breakdown.timeBonus > 0 && (
              <div className="flex justify-between">
                <span>Beat-the-Clock Bonus</span>
                <span className="font-mono font-semibold text-amber-400">+{xp.breakdown.timeBonus} XP</span>
              </div>
            )}
            {xp.breakdown.streakBonus > 0 && (
              <div className="flex justify-between">
                <span>Daily Streak Bonus</span>
                <span className="font-mono font-semibold text-amber-400">+{xp.breakdown.streakBonus} XP</span>
              </div>
            )}
            {xp.breakdown.dailyChallengeBonusXp > 0 && (
              <div className="flex justify-between">
                <span>Daily Challenges Completed</span>
                <span className="font-mono font-semibold text-emerald-400">+{xp.breakdown.dailyChallengeBonusXp} XP</span>
              </div>
            )}
            {xp.breakdown.achievementBonusXp > 0 && (
              <div className="flex justify-between">
                <span>Medals Unlocked</span>
                <span className="font-mono font-semibold text-amber-400">+{xp.breakdown.achievementBonusXp} XP</span>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/70 dark:bg-slate-900/40 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Level Progression
              </span>
              <span className="text-xs font-bold text-cyan-500">
                Level {levelState.level} • {levelState.rankTitle}
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden mt-3">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${levelState.progressPercent}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-teal-400 to-violet-500"
              />
            </div>
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-2 font-mono">
              <span>{levelState.currentLevelXp} XP in level</span>
              <span>{levelState.xpToNextLevel} XP to Level {levelState.level + 1}</span>
            </div>
          </div>

          {completedDailyChallenges.length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-bold text-emerald-500 mb-1">Daily Challenges Completed:</p>
              <div className="flex flex-wrap gap-1.5">
                {completedDailyChallenges.map((c) => (
                  <span
                    key={c.code}
                    className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-semibold"
                  >
                    {c.title} (+{c.xpReward} XP)
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Newly Unlocked Medals */}
      {newlyUnlockedAchievements.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2 text-amber-400">
            <Award className="w-4 h-4" aria-hidden="true" />
            New Medals Unlocked!
          </h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {newlyUnlockedAchievements.map((ach) => (
              <AchievementBadge key={ach.id} achievement={{ ...ach, unlocked: true }} compact />
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          Retry Same Passage
        </button>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-sm font-semibold shadow-lg shadow-cyan-500/20 hover:opacity-95 transition-opacity"
        >
          <span>{nextLabel}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </motion.section>
  );
}
