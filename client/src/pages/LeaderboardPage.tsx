import React, { useEffect, useState } from 'react';
import { Trophy, Medal, Zap, Award } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { LeaderboardEntry } from '../types';

export function LeaderboardPage() {
  const { user } = useAuth();
  const [period, setPeriod] = useState<'all_time' | 'weekly'>('all_time');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [currentUserRank, setCurrentUserRank] = useState<LeaderboardEntry | null>(null);
  const [periodKey, setPeriodKey] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.gamification
      .leaderboard(period)
      .then((res) => {
        setEntries(res.entries);
        setCurrentUserRank(res.currentUserRank);
        setPeriodKey(res.periodKey);
      })
      .finally(() => setLoading(false));
  }, [period, user?.id]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-amber-500" aria-hidden="true" />
            Global Leaderboard
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Compare XP, levels, peak WPM, and unlocked medals with fellow TypeQuest learners.
          </p>
        </div>

        <div className="flex gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
          <button
            type="button"
            onClick={() => setPeriod('all_time')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              period === 'all_time' ? 'bg-cyan-500 text-white' : 'text-slate-500'
            }`}
          >
            All-Time
          </button>
          <button
            type="button"
            onClick={() => setPeriod('weekly')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              period === 'weekly' ? 'bg-cyan-500 text-white' : 'text-slate-500'
            }`}
          >
            This Week ({periodKey || 'Current'})
          </button>
        </div>
      </div>

      {currentUserRank && (
        <div className="rounded-2xl border border-cyan-500/35 bg-cyan-500/10 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-cyan-500 text-white font-mono font-extrabold flex items-center justify-center">
              #{currentUserRank.rank}
            </span>
            <div>
              <p className="text-sm font-bold">Your Current Standing ({currentUserRank.displayName})</p>
              <p className="text-xs text-slate-500 dark:text-slate-300">
                Level {currentUserRank.level} • {currentUserRank.rankTitle} • {currentUserRank.badgeCount} Medals
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6 font-mono text-sm">
            <div>
              <span className="text-[11px] block text-slate-500">XP</span>
              <span className="font-bold text-cyan-500">{currentUserRank.xp.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-[11px] block text-slate-500">Best WPM</span>
              <span className="font-bold text-amber-500">{currentUserRank.highestWpm}</span>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] overflow-hidden shadow-xl">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500 animate-pulse">Loading leaderboard...</div>
        ) : entries.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No leaderboard entries recorded for this period yet. Complete a typing test to claim #1!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="visually-hidden">TypeQuest global rankings</caption>
              <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                <tr>
                  <th scope="col" className="py-3.5 px-5">Rank</th>
                  <th scope="col" className="py-3.5 px-4">Player</th>
                  <th scope="col" className="py-3.5 px-4">Level &amp; Title</th>
                  <th scope="col" className="py-3.5 px-4">Total XP</th>
                  <th scope="col" className="py-3.5 px-4">Peak WPM</th>
                  <th scope="col" className="py-3.5 px-5 text-right">Badges</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {entries.map((row) => (
                  <tr
                    key={row.userId}
                    className={
                      row.isCurrentUser ? 'bg-cyan-500/10 font-semibold' : 'hover:bg-slate-50/60 dark:hover:bg-slate-900/40'
                    }
                  >
                    <td className="py-3.5 px-5 font-mono font-bold">
                      {row.rank <= 3 ? (
                        <span
                          className={`inline-flex items-center gap-1 ${
                            row.rank === 1
                              ? 'text-amber-400'
                              : row.rank === 2
                              ? 'text-slate-400'
                              : 'text-orange-400'
                          }`}
                        >
                          <Medal className="w-4 h-4" aria-hidden="true" />#{row.rank}
                        </span>
                      ) : (
                        `#${row.rank}`
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                          style={{ backgroundColor: row.avatarColor }}
                        >
                          {row.displayName.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <p className="font-bold">
                            {row.displayName} {row.isCurrentUser && <span className="text-xs text-cyan-500">(You)</span>}
                          </p>
                          <p className="text-[11px] text-slate-500">@{row.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
                        Lv.{row.level} • {row.rankTitle}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-cyan-500">{row.xp.toLocaleString()} XP</td>
                    <td className="py-3.5 px-4 font-mono">
                      <span className="inline-flex items-center gap-1 text-amber-500 font-bold">
                        <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                        {row.highestWpm}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono">
                      <span className="inline-flex items-center gap-1 text-violet-400 font-bold">
                        <Award className="w-3.5 h-3.5" aria-hidden="true" />
                        {row.badgeCount}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
