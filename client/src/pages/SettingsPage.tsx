import React, { useEffect, useState } from 'react';
import { Save, UserCog, Volume2, Palette, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { CategoryInfo } from '../types';

export function SettingsPage({ onOpenAuth }: { onOpenAuth: () => void }) {
  const { user, updateSettings } = useAuth();
  const [categories, setCategories] = useState<CategoryInfo[]>([]);

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [preferredCategory, setPreferredCategory] = useState('science-tech');
  const [speechSpeed, setSpeechSpeed] = useState(1.0);
  const [soundFeedback, setSoundFeedback] = useState(true);
  const [liveWpm, setLiveWpm] = useState(true);
  const [strictMode, setStrictMode] = useState(false);

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    api.knowledge
      .categories()
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user?.profile) return;
    setDisplayName(user.profile.displayName);
    setUsername(user.username);
    setTheme(user.profile.theme);
    setPreferredCategory(user.profile.preferredCategory);
    setSpeechSpeed(user.profile.speechSpeed);
    setSoundFeedback(user.profile.soundFeedback);
    setLiveWpm(user.profile.liveWpm);
    setStrictMode(user.profile.strictMode);
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setErrorMsg('');
    try {
      await updateSettings({
        displayName,
        username,
        theme,
        preferredCategory,
        speechSpeed,
        soundFeedback,
        liveWpm,
        strictMode,
      });
      setSavedMsg('Preferences saved to your profile!');
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not update settings.');
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5">
          <UserCog className="w-7 h-7 text-cyan-500" aria-hidden="true" />
          Profile &amp; Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Customize your TypeQuest identity, appearance, speech synthesis rate, and typing engine rules.
        </p>
      </div>

      {user.isGuest && (
        <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-cyan-500 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold">You are currently using a Guest Profile</p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Create an account to claim a permanent login and keep all your XP, streak, and medals safe.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-xs font-bold shrink-0"
          >
            Upgrade Account
          </button>
        </div>
      )}

      {savedMsg && (
        <div role="status" className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          {savedMsg}
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-6 sm:p-8 shadow-xl space-y-6"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-displayname" className="block text-xs font-bold mb-1.5">
              Display Name
            </label>
            <input
              id="settings-displayname"
              type="text"
              required
              minLength={2}
              maxLength={40}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            />
          </div>

          <div>
            <label htmlFor="settings-username" className="block text-xs font-bold mb-1.5">
              Username
            </label>
            <input
              id="settings-username"
              type="text"
              required
              minLength={3}
              maxLength={24}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-theme" className="block text-xs font-bold mb-1.5 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-cyan-500" aria-hidden="true" />
              Appearance Theme
            </label>
            <select
              id="settings-theme"
              value={theme}
              onChange={(e) => setTheme(e.target.value as 'dark' | 'light')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            >
              <option value="dark">Dark Mode (Default)</option>
              <option value="light">Light Mode</option>
            </select>
          </div>

          <div>
            <label htmlFor="settings-category" className="block text-xs font-bold mb-1.5">
              Preferred Knowledge Category
            </label>
            <select
              id="settings-category"
              value={preferredCategory}
              onChange={(e) => setPreferredCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="settings-speed" className="block text-xs font-bold mb-1.5 flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
            Default Eyes-Free Speech Speed ({speechSpeed}x)
          </label>
          <input
            id="settings-speed"
            type="range"
            min="0.6"
            max="1.6"
            step="0.05"
            value={speechSpeed}
            onChange={(e) => setSpeechSpeed(Number(e.target.value))}
            className="w-full accent-cyan-500"
          />
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <span className="text-sm font-semibold block">Audio Keystroke &amp; Completion Chimes</span>
              <span className="text-xs text-slate-500">Play subtle Web Audio feedback on errors and completion.</span>
            </div>
            <input
              type="checkbox"
              checked={soundFeedback}
              onChange={(e) => setSoundFeedback(e.target.checked)}
              className="w-4 h-4 accent-cyan-500"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <span className="text-sm font-semibold block">Show Live WPM While Typing</span>
              <span className="text-xs text-slate-500">Display real-time WPM counter above the passage.</span>
            </div>
            <input
              type="checkbox"
              checked={liveWpm}
              onChange={(e) => setLiveWpm(e.target.checked)}
              className="w-4 h-4 accent-cyan-500"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <span className="text-sm font-semibold block">Strict Typing Mode</span>
              <span className="text-xs text-slate-500">Prevent advancing the cursor until the correct character is typed.</span>
            </div>
            <input
              type="checkbox"
              checked={strictMode}
              onChange={(e) => setStrictMode(e.target.checked)}
              className="w-4 h-4 accent-cyan-500"
            />
          </label>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-sm font-bold shadow-lg hover:opacity-95 disabled:opacity-60"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
