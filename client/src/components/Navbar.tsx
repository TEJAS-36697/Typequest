import React, { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Keyboard,
  LayoutDashboard,
  Headphones,
  BookOpen,
  Trophy,
  Award,
  Settings,
  Sun,
  Moon,
  Flame,
  UserCircle2,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/practice', label: 'Practice', icon: Keyboard },
  { to: '/eyes-free', label: 'Eyes-Free', icon: Headphones },
  { to: '/knowledge', label: 'Knowledge Hub', icon: BookOpen },
  { to: '/achievements', label: 'Medals', icon: Award },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
];

export function Navbar({ onOpenAuth }: { onOpenAuth: () => void }) {
  const { user, theme, toggleTheme, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const profile = user?.profile;
  const streak = user?.streak;
  const levelState = user?.levelState;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#070b14]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 via-teal-400 to-violet-600 p-[1px] shadow-lg shadow-cyan-500/20">
              <div className="w-full h-full rounded-[11px] bg-slate-950 flex items-center justify-center">
                <Keyboard className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" aria-hidden="true" />
              </div>
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-cyan-500 to-violet-500 bg-clip-text text-transparent">
                TypeQuest
              </span>
              <span className="hidden xl:block text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400 -mt-1">
                Type. Learn. Level Up.
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop Nav */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 shadow-sm ring-1 ring-cyan-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`
              }
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Right Status & Controls */}
        <div className="flex items-center gap-2">
          {user && profile && (
            <div className="hidden sm:flex items-center gap-2 mr-1">
              <div
                className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-xs font-semibold"
                title="Daily Practice Streak"
              >
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{streak?.currentStreak ?? 0}d</span>
              </div>
              <Link
                to="/dashboard"
                className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-cyan-500/40 transition-colors"
              >
                <span className="text-cyan-600 dark:text-cyan-400">Lv.{levelState?.level ?? profile.level}</span>
                <span className="text-slate-400">|</span>
                <span className="text-slate-700 dark:text-slate-200">{profile.totalXp} XP</span>
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-cyan-500/50 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>

          <Link
            to="/settings"
            aria-label="Profile and Settings"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-cyan-500/50 transition-colors"
          >
            <Settings className="w-4 h-4" />
          </Link>

          {user?.isGuest ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-xs font-semibold shadow-md shadow-cyan-500/20 hover:opacity-95 transition-opacity"
            >
              <UserCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Save Progress</span>
            </button>
          ) : (
            <div className="hidden sm:flex items-center gap-1.5">
              <Link
                to="/settings"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: profile?.avatarColor || '#06b6d4' }}
                />
                <span className="max-w-[96px] truncate">{profile?.displayName || user?.username}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-rose-500 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] px-4 py-4 space-y-2">
          <nav aria-label="Mobile" className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium ${
                    isActive
                      ? 'bg-cyan-500/15 text-cyan-500 ring-1 ring-cyan-500/30'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                  }`
                }
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            {user?.isGuest ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth();
                }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-sm font-semibold"
              >
                Sign In or Create Account
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="w-full py-2 rounded-xl border border-rose-500/30 text-rose-500 text-sm font-semibold"
              >
                Sign Out ({profile?.displayName})
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
