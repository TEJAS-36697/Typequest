const TOKEN_KEY = 'typequest_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  auth: {
    guest: () => request<{ token: string; user: any }>('/auth/guest', { method: 'POST' }),
    register: (body: { username: string; displayName?: string; email: string; password: string }) =>
      request<{ token: string; user: any }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    login: (body: { identifier: string; password: string }) =>
      request<{ token: string; user: any }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    me: () => request<{ user: any }>('/auth/me'),
  },
  profile: {
    dashboard: () => request<any>('/profile/dashboard'),
    updateSettings: (body: Record<string, any>) =>
      request<{ user: any }>('/profile/settings', {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
  },
  knowledge: {
    categories: () => request<{ categories: any[]; status: any }>('/knowledge/categories'),
    items: (params: { category?: string; type?: string; search?: string } = {}) => {
      const sp = new URLSearchParams();
      if (params.category) sp.set('category', params.category);
      if (params.type) sp.set('type', params.type);
      if (params.search) sp.set('search', params.search);
      return request<{ items: any[]; status: any }>(`/knowledge/items?${sp.toString()}`);
    },
    exercise: (params: {
      category?: string;
      mode?: string;
      difficulty?: string;
      itemId?: string;
      excludeId?: string;
    }) => {
      const sp = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v) sp.set(k, v);
      });
      return request<{ exercise: any; status: any }>(`/knowledge/exercise?${sp.toString()}`);
    },
    refresh: () => request<{ status: any; totalItems: number }>('/knowledge/refresh', { method: 'POST' }),
  },
  typing: {
    submit: (body: Record<string, any>) =>
      request<any>('/typing/submit', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    history: (limit = 20) => request<{ results: any[] }>(`/typing/history?limit=${limit}`),
  },
  gamification: {
    achievements: () => request<{ achievements: any[]; unlockedCount: number; totalCount: number }>('/gamification/achievements'),
    leaderboard: (period: 'weekly' | 'all_time' = 'all_time') =>
      request<{ period: string; periodKey: string; entries: any[]; currentUserRank: any }>(
        `/gamification/leaderboard?period=${period}`
      ),
    dailyChallenges: () => request<{ dailyChallenges: any[] }>('/gamification/daily-challenges'),
    levels: () => request<{ levels: any[] }>('/gamification/levels'),
  },
};
