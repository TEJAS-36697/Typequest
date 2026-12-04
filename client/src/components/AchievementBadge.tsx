import React from 'react';
import {
  Footprints,
  Zap,
  Flame,
  Target,
  Sparkles,
  BookOpen,
  Newspaper,
  CalendarCheck,
  Headphones,
  Crown,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import type { Achievement } from '../types';

const ICON_MAP: Record<string, React.ComponentType<any>> = {
  Footprints,
  Zap,
  Flame,
  Target,
  Sparkles,
  BookOpen,
  Newspaper,
  CalendarCheck,
  Headphones,
  Crown,
};

export function AchievementBadge({
  achievement,
  compact = false,
}: {
  achievement: Achievement;
  compact?: boolean;
}) {
  const Icon = ICON_MAP[achievement.icon] || Sparkles;
  const unlocked = Boolean(achievement.unlocked);

  return (
    <div
      className={`relative rounded-2xl border p-4 transition-all ${
        unlocked
          ? 'border-cyan-500/30 bg-gradient-to-br from-white to-slate-50 dark:from-[#121c30] dark:to-[#0d1424] shadow-lg shadow-cyan-500/5'
          : 'border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 opacity-80'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 relative ${
            unlocked ? 'shadow-lg' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
          }`}
          style={
            unlocked
              ? {
                  background: `linear-gradient(135deg, ${achievement.badgeColor}33, ${achievement.badgeColor}15)`,
                  border: `1px solid ${achievement.badgeColor}66`,
                  color: achievement.badgeColor,
                }
              : undefined
          }
        >
          <Icon className="w-6 h-6" aria-hidden="true" />
          {!unlocked && (
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-slate-700 text-slate-200 flex items-center justify-center border border-slate-900">
              <Lock className="w-2.5 h-2.5" aria-hidden="true" />
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-sm truncate">{achievement.title}</h3>
            {unlocked ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-500 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Unlocked
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-amber-500 shrink-0">
                +{achievement.xpReward} XP
              </span>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
            {achievement.description}
          </p>

          {!compact && typeof achievement.progressPercent === 'number' && (
            <div className="mt-3">
              <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                <span>Progress</span>
                <span className="font-mono">
                  {achievement.currentValue ?? 0} / {achievement.requirementValue}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${achievement.progressPercent}%`,
                    backgroundColor: unlocked ? '#10b981' : achievement.badgeColor,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
