import React, { useEffect, useState } from 'react';
import { Award, Filter } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { AchievementBadge } from '../components/AchievementBadge';
import type { Achievement } from '../types';

export function AchievementsPage() {
  const { user } = useAuth();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [unlockedCount, setUnlockedCount] = useState(0);
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.gamification
      .achievements()
      .then((res) => {
        setAchievements(res.achievements);
        setUnlockedCount(res.unlockedCount);
      })
      .finally(() => setLoading(false));
  }, [user?.id, user?.profile?.totalTests]);

  const filtered = achievements.filter((a) => {
    if (filter === 'unlocked') return a.unlocked;
    if (filter === 'locked') return !a.unlocked;
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5">
            <Award className="w-7 h-7 text-amber-500" aria-hidden="true" />
            Medals &amp; Achievements
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Unlock badges automatically as you build speed, accuracy, knowledge mastery, and audio recall.
          </p>
        </div>

        <div className="px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] text-xs font-bold">
          Unlocked:{' '}
          <span className="text-cyan-500 font-mono">
            {unlockedCount} / {achievements.length}
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-slate-400" aria-hidden="true" />
        {(['all', 'unlocked', 'locked'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize transition-colors ${
              filter === f
                ? 'bg-cyan-500 text-white'
                : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-32 rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
          No medals match the selected filter yet.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ach) => (
            <AchievementBadge key={ach.id} achievement={ach} />
          ))}
        </div>
      )}
    </div>
  );
}
