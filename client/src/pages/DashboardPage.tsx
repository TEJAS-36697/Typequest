import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Flame,
  Zap,
  Target,
  Trophy,
  Keyboard,
  Headphones,
  CheckCircle2,
  Circle,
  Award,
  Clock,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { AchievementBadge } from '../components/AchievementBadge';
import type { Achievement, LevelState, TypingResult, UserDailyChallenge } from '../types';

export function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<{
    profile: any;
    streak: any;
    levelState: LevelState;
    recentResults: TypingResult[];
    dailyChallenges: UserDailyChallenge[];
    unlockedMedals: Achievement[];
    totalMedalsCount: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;
    setLoading(true);
    api.profile
      .dashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load dashboard');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  if (authLoading || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6 animate-pulse">
        <div className="h-32 rounded-3xl bg-slate-200 dark:bg-slate-800/60" />
        <div className="grid sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-rose-500 font-semibold">{error || 'Unable to load dashboard.'}</p>
      </div>
    );
  }

  const { profile, streak, levelState, recentResults, dailyChallenges, unlockedMedals, totalMedalsCount } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Welcome & Level Banner */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-white via-white to-cyan-500/5 dark:from-[#0f1626] dark:via-[#0f1626] dark:to-cyan-950/20 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-500">
              <span>{user?.isGuest ? 'Guest Session' : `@${user?.username}`}</span>
              <span>•</span>
              <span>{levelState.rankTitle} Rank</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Welcome back, {profile.displayName}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {profile.totalTests === 0
                ? 'Start your first knowledge typing exercise or Eyes-Free challenge to earn XP!'
                : `You have completed ${profile.totalTests} exercises with ${profile.totalCorrectChars.toLocaleString()} accurate characters.`}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/practice"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-sm font-bold shadow-lg shadow-cyan-500/20 hover:opacity-95"
            >
              <Keyboard className="w-4 h-4" aria-hidden="true" />
              Start Practice
            </Link>
            <Link
              to="/eyes-free"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl border border-teal-500/40 bg-teal-500/10 text-teal-600 dark:text-teal-300 text-sm font-bold hover:bg-teal-500/20 transition-colors"
            >
              <Headphones className="w-4 h-4" aria-hidden="true" />
              Eyes-Free Mode
            </Link>
          </div>
        </div>

        {/* Animated XP Bar */}
        <div className="mt-6 pt-6 border-t border-slate-200/80 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold mb-2">
            <span className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-500 font-bold">
                Level {levelState.level}
              </span>
              <span className="text-slate-600 dark:text-slate-300">{levelState.rankTitle}</span>
            </span>
            <span className="font-mono text-slate-500 dark:text-slate-400">
              {profile.totalXp.toLocaleString()} Total XP • {levelState.xpToNextLevel} XP to Level {levelState.level + 1}
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${levelState.progressPercent}%` }}
              transition={{ duration: 0.7 }}
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-teal-400 to-violet-500"
            />
          </div>
        </div>
      </section>

      {/* Core KPI Grid */}
      <section aria-label="Statistics Summary" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Average WPM</span>
            <TrendingUp className="w-4 h-4 text-cyan-500" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold font-mono mt-2 text-cyan-500">{profile.avgWpm}</p>
          <p className="text-xs text-slate-500 mt-1">Across {profile.totalTests} exercises</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Highest WPM</span>
            <Zap className="w-4 h-4 text-amber-500" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold font-mono mt-2 text-amber-500">{profile.highestWpm}</p>
          <p className="text-xs text-slate-500 mt-1">Personal speed record</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Best Accuracy</span>
            <Target className="w-4 h-4 text-emerald-500" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold font-mono mt-2 text-emerald-500">{profile.bestAccuracy}%</p>
          <p className="text-xs text-slate-500 mt-1">Precision benchmark</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Daily Streak</span>
            <Flame className="w-4 h-4 text-rose-500" aria-hidden="true" />
          </div>
          <p className="text-3xl font-extrabold font-mono mt-2 text-rose-500">
            {streak?.currentStreak ?? 0} <span className="text-base font-sans">days</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">Longest: {streak?.longestStreak ?? 0} days</p>
        </div>
      </section>

      {/* Daily Challenges + Recent Activity */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" aria-hidden="true" />
              Daily Challenges
            </h2>
            <Link
              to="/practice?mode=daily"
              className="text-xs font-bold text-cyan-500 hover:underline"
            >
              Play Daily Passage →
            </Link>
          </div>

          <div className="space-y-3">
            {dailyChallenges.map((dc) => {
              const pct = Math.min(100, Math.round((dc.progress / dc.challenge.targetValue) * 100));
              return (
                <div
                  key={dc.id}
                  className={`rounded-2xl border p-3.5 ${
                    dc.completed
                      ? 'border-emerald-500/30 bg-emerald-500/5'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {dc.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                      )}
                      <div>
                        <p className="text-sm font-bold">{dc.challenge.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{dc.challenge.description}</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-amber-500 shrink-0">+{dc.challenge.xpReward} XP</span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${dc.completed ? 'bg-emerald-500' : 'bg-cyan-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">
                      {dc.progress}/{dc.challenge.targetValue}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-cyan-500" aria-hidden="true" />
              Recent Activity
            </h2>
            <span className="text-xs text-slate-500">Latest 10 exercises</span>
          </div>

          {recentResults.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No completed typing sessions yet. Complete your first passage to see real analytics here!
              </p>
              <Link
                to="/practice"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500 text-white text-xs font-bold"
              >
                Start First Test
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <caption className="visually-hidden">Recent typing test results</caption>
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                    <th scope="col" className="pb-2.5 font-semibold">Mode / Category</th>
                    <th scope="col" className="pb-2.5 font-semibold">WPM</th>
                    <th scope="col" className="pb-2.5 font-semibold">Accuracy</th>
                    <th scope="col" className="pb-2.5 font-semibold">XP</th>
                    <th scope="col" className="pb-2.5 font-semibold">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {recentResults.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-3">
                        <span className="font-semibold capitalize">{r.mode}</span>
                        <span className="block text-[11px] text-slate-500">{r.category}</span>
                      </td>
                      <td className="py-3 font-mono font-bold text-cyan-500">{r.wpm}</td>
                      <td className="py-3 font-mono text-emerald-500">{r.accuracy}%</td>
                      <td className="py-3 font-mono font-semibold text-amber-500">+{r.xpEarned}</td>
                      <td className="py-3 font-mono text-slate-500">{r.timeTakenSeconds}s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Medals Preview */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <Award className="w-5 h-5 text-violet-500" aria-hidden="true" />
            Medals ({unlockedMedals.length} / {totalMedalsCount} Unlocked)
          </h2>
          <Link to="/achievements" className="text-xs font-bold text-cyan-500 hover:underline">
            View All Achievements →
          </Link>
        </div>

        {unlockedMedals.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Complete your first exercise to unlock the <strong>First Step</strong> medal!
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {unlockedMedals.slice(0, 6).map((medal) => (
              <AchievementBadge key={medal.id} achievement={{ ...medal, unlocked: true }} compact />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
