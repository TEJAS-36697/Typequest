import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getStoredToken, setStoredToken } from '../lib/api';
import type { AuthUser } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  theme: 'dark' | 'light';
  setThemeLocal: (theme: 'dark' | 'light') => void;
  toggleTheme: () => Promise<void>;
  refreshUser: () => Promise<void>;
  ensureSession: () => Promise<AuthUser>;
  login: (identifier: string, password: string) => Promise<void>;
  register: (data: { username: string; displayName?: string; email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  updateSettings: (settings: Record<string, any>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const THEME_STORAGE_KEY = 'typequest_theme';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });

  const applyThemeClass = useCallback((t: 'dark' | 'light') => {
    setTheme(t);
    localStorage.setItem(THEME_STORAGE_KEY, t);
    const root = document.documentElement;
    if (t === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, []);

  useEffect(() => {
    applyThemeClass(theme);
  }, [applyThemeClass, theme]);

  const initSession = useCallback(async () => {
    setLoading(true);
    try {
      const token = getStoredToken();
      if (token) {
        try {
          const res = await api.auth.me();
          setUser(res.user);
          if (res.user?.profile?.theme) {
            applyThemeClass(res.user.profile.theme);
          }
          setLoading(false);
          return;
        } catch {
          setStoredToken(null);
        }
      }
      // Automatic persistent guest session so progress always saves
      const guestRes = await api.auth.guest();
      setStoredToken(guestRes.token);
      setUser(guestRes.user);
    } catch (err) {
      console.error('Session initialization failed:', err);
    } finally {
      setLoading(false);
    }
  }, [applyThemeClass]);

  useEffect(() => {
    initSession();
  }, [initSession]);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) return;
    try {
      const res = await api.auth.me();
      setUser(res.user);
    } catch {
      // Ignore transient refresh failures
    }
  }, []);

  const ensureSession = useCallback(async (): Promise<AuthUser> => {
    if (user) return user;
    const guestRes = await api.auth.guest();
    setStoredToken(guestRes.token);
    setUser(guestRes.user);
    return guestRes.user;
  }, [user]);

  const login = useCallback(
    async (identifier: string, password: string) => {
      const res = await api.auth.login({ identifier, password });
      setStoredToken(res.token);
      setUser(res.user);
      if (res.user?.profile?.theme) {
        applyThemeClass(res.user.profile.theme);
      }
    },
    [applyThemeClass]
  );

  const register = useCallback(
    async (data: { username: string; displayName?: string; email: string; password: string }) => {
      const res = await api.auth.register(data);
      setStoredToken(res.token);
      setUser(res.user);
    },
    []
  );

  const logout = useCallback(async () => {
    setStoredToken(null);
    const guestRes = await api.auth.guest();
    setStoredToken(guestRes.token);
    setUser(guestRes.user);
  }, []);

  const updateSettings = useCallback(
    async (settings: Record<string, any>) => {
      const res = await api.profile.updateSettings(settings);
      setUser((prev) => (prev ? { ...prev, ...res.user } : res.user));
      if (settings.theme === 'dark' || settings.theme === 'light') {
        applyThemeClass(settings.theme);
      }
    },
    [applyThemeClass]
  );

  const toggleTheme = useCallback(async () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    applyThemeClass(next);
    if (getStoredToken()) {
      try {
        await api.profile.updateSettings({ theme: next });
        setUser((prev) =>
          prev ? { ...prev, profile: { ...prev.profile, theme: next } } : prev
        );
      } catch {
        // Theme still updated locally
      }
    }
  }, [theme, applyThemeClass]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        theme,
        setThemeLocal: applyThemeClass,
        toggleTheme,
        refreshUser,
        ensureSession,
        login,
        register,
        logout,
        updateSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
