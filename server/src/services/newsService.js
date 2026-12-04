import cron from 'node-cron';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { CATEGORIES } from '../config/gamification.js';

/**
 * Pluggable News Provider Service
 * Supports 'newsapi' (NewsAPI.org), 'gnews' (GNews.io), and 'curated' fallback.
 * Never fabricates news or fake publication dates.
 */

const NEWS_CATEGORIES = ['breaking-news', 'indian-current-affairs', 'world-news', 'science-tech'];

let newsServiceState = {
  provider: env.newsProvider,
  hasApiKey: Boolean(env.newsApiKey && env.newsApiKey.trim().length > 0),
  lastRefreshAt: null,
  lastSuccessAt: null,
  status: 'curated_fallback', // 'live' | 'cached' | 'curated_fallback' | 'error_fallback'
  message: 'Using curated sample passages & GK knowledge base (no live News API key configured).',
};

function sanitizePassageText(text) {
  if (!text) return '';
  return text
    .replace(/\[\+\d+\s*chars\]/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, '-')
    .trim();
}

async function fetchFromNewsApi(category) {
  const apiKey = env.newsApiKey;
  let url = '';

  if (category === 'indian-current-affairs') {
    url = `https://newsapi.org/v2/top-headlines?country=${encodeURIComponent(env.newsCountry || 'in')}&pageSize=6&apiKey=${encodeURIComponent(apiKey)}`;
  } else if (category === 'science-tech') {
    url = `https://newsapi.org/v2/top-headlines?category=technology&language=en&pageSize=6&apiKey=${encodeURIComponent(apiKey)}`;
  } else if (category === 'world-news') {
    url = `https://newsapi.org/v2/top-headlines?category=general&language=en&pageSize=6&apiKey=${encodeURIComponent(apiKey)}`;
  } else {
    url = `https://newsapi.org/v2/top-headlines?language=en&pageSize=6&apiKey=${encodeURIComponent(apiKey)}`;
  }

  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) {
    throw new Error(`NewsAPI responded with HTTP ${response.status}`);
  }
  const data = await response.json();
  if (data.status !== 'ok' || !Array.isArray(data.articles)) {
    throw new Error(data.message || 'Invalid response from NewsAPI');
  }

  return data.articles
    .filter((a) => a.title && (a.description || a.content))
    .map((a) => {
      const desc = sanitizePassageText(a.description || '');
      const body = sanitizePassageText(a.content || desc);
      const combined = desc.length >= 60 ? desc : `${sanitizePassageText(a.title)}. ${body}`.trim();
      return {
        category,
        provider: 'newsapi',
        title: sanitizePassageText(a.title),
        description: desc || sanitizePassageText(a.title),
        content: combined.length >= 45 ? combined : `${sanitizePassageText(a.title)}. ${desc}`.trim(),
        sourceName: a.source?.name || 'NewsAPI Source',
        sourceUrl: a.url || null,
        publishedAt: a.publishedAt ? new Date(a.publishedAt) : null,
        isLive: true,
      };
    });
}

async function fetchFromGNews(category) {
  const apiKey = env.newsApiKey;
  let url = '';

  if (category === 'indian-current-affairs') {
    url = `https://gnews.io/api/v4/top-headlines?country=${encodeURIComponent(env.newsCountry || 'in')}&lang=en&max=6&apikey=${encodeURIComponent(apiKey)}`;
  } else if (category === 'science-tech') {
    url = `https://gnews.io/api/v4/top-headlines?category=technology&lang=en&max=6&apikey=${encodeURIComponent(apiKey)}`;
  } else if (category === 'world-news') {
    url = `https://gnews.io/api/v4/top-headlines?category=world&lang=en&max=6&apikey=${encodeURIComponent(apiKey)}`;
  } else {
    url = `https://gnews.io/api/v4/top-headlines?category=breaking-news&lang=en&max=6&apikey=${encodeURIComponent(apiKey)}`;
  }

  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) {
    throw new Error(`GNews responded with HTTP ${response.status}`);
  }
  const data = await response.json();
  if (!Array.isArray(data.articles)) {
    throw new Error('Invalid response from GNews');
  }

  return data.articles
    .filter((a) => a.title && (a.description || a.content))
    .map((a) => {
      const desc = sanitizePassageText(a.description || '');
      const body = sanitizePassageText(a.content || desc);
      const combined = desc.length >= 60 ? desc : `${sanitizePassageText(a.title)}. ${body}`.trim();
      return {
        category,
        provider: 'gnews',
        title: sanitizePassageText(a.title),
        description: desc || sanitizePassageText(a.title),
        content: combined,
        sourceName: a.source?.name || 'GNews Source',
        sourceUrl: a.url || null,
        publishedAt: a.publishedAt ? new Date(a.publishedAt) : null,
        isLive: true,
      };
    });
}

const providerAdapters = {
  newsapi: fetchFromNewsApi,
  gnews: fetchFromGNews,
};

export async function refreshNewsCache(force = false) {
  const now = new Date();
  newsServiceState.lastRefreshAt = now.toISOString();
  const hasKey = Boolean(env.newsApiKey && env.newsApiKey.trim().length > 0);
  newsServiceState.hasApiKey = hasKey;
  newsServiceState.provider = env.newsProvider;

  if (!hasKey || env.newsProvider === 'curated' || !providerAdapters[env.newsProvider]) {
    newsServiceState.status = 'curated_fallback';
    newsServiceState.message = hasKey
      ? `Provider "${env.newsProvider}" set to curated mode. Showing verified sample passages and GK facts.`
      : 'No live News API key configured. Using curated sample passages and GK knowledge base.';
    return getNewsStatus();
  }

  try {
    const adapter = providerAdapters[env.newsProvider];
    const expiresAt = new Date(now.getTime() + env.newsRefreshMinutes * 60 * 1000);
    let totalInserted = 0;

    for (const category of NEWS_CATEGORIES) {
      if (!force) {
        const existingValid = await prisma.newsCache.count({
          where: { category, expiresAt: { gt: now }, isLive: true },
        });
        if (existingValid > 0) continue;
      }

      const articles = await adapter(category);
      if (articles.length > 0) {
        await prisma.newsCache.deleteMany({ where: { category, isLive: true } });
        await prisma.newsCache.createMany({
          data: articles.map((a) => ({
            ...a,
            fetchedAt: now,
            expiresAt,
          })),
        });
        totalInserted += articles.length;
      }
    }

    newsServiceState.status = 'live';
    newsServiceState.lastSuccessAt = now.toISOString();
    newsServiceState.message =
      totalInserted > 0
        ? `Live news refreshed via ${env.newsProvider} (${totalInserted} articles cached).`
        : `Live news cache is up to date via ${env.newsProvider}.`;
  } catch (err) {
    console.warn('[NewsService] Live fetch failed, falling back safely:', err.message);
    const cachedCount = await prisma.newsCache.count({ where: { isLive: true } });
    if (cachedCount > 0) {
      newsServiceState.status = 'cached';
      newsServiceState.message = `Live news provider temporarily unavailable (${err.message}). Showing previously cached news.`;
    } else {
      newsServiceState.status = 'error_fallback';
      newsServiceState.message = `Live news provider unavailable (${err.message}). Showing curated sample passages instead.`;
    }
  }

  return getNewsStatus();
}

export function getNewsStatus() {
  return {
    ...newsServiceState,
    refreshIntervalMinutes: env.newsRefreshMinutes,
  };
}

export async function getKnowledgeFeed({ category = 'all', type = 'all', search = '' } = {}) {
  const now = new Date();
  const whereNews = {};
  const whereKnowledge = {};

  if (category && category !== 'all') {
    whereNews.category = category;
    whereKnowledge.category = category;
  } else if (type === 'news') {
    const newsCats = CATEGORIES.filter((c) => c.type === 'news').map((c) => c.id);
    whereNews.category = { in: newsCats };
    whereKnowledge.category = { in: newsCats };
  } else if (type === 'gk') {
    const gkCats = CATEGORIES.filter((c) => c.type === 'gk').map((c) => c.id);
    whereNews.category = { in: gkCats };
    whereKnowledge.category = { in: gkCats };
  }

  const cachedLiveArticles = await prisma.newsCache.findMany({
    where: whereNews,
    orderBy: [{ publishedAt: 'desc' }, { fetchedAt: 'desc' }],
  });

  const curatedItems = await prisma.knowledgeItem.findMany({
    where: whereKnowledge,
    orderBy: { createdAt: 'asc' },
  });

  const normalizedLive = cachedLiveArticles.map((item) => {
    const isExpired = item.expiresAt < now;
    return {
      id: item.id,
      category: item.category,
      title: item.title,
      content: item.content,
      shortSentence: item.description || item.title,
      wordList: extractKeywords(item.content),
      sourceName: item.sourceName,
      sourceUrl: item.sourceUrl,
      publishedAt: item.publishedAt,
      fetchedAt: item.fetchedAt,
      isLiveNews: !isExpired,
      isCachedNews: isExpired,
      isSample: false,
      contentOriginLabel: isExpired ? 'Cached News' : 'Live News',
    };
  });

  const normalizedCurated = curatedItems.map((item) => {
    let parsedWords = [];
    try {
      parsedWords = JSON.parse(item.wordList || '[]');
    } catch {
      parsedWords = extractKeywords(item.content);
    }
    const isNewsCategory = ['breaking-news', 'indian-current-affairs', 'world-news'].includes(item.category);
    return {
      id: item.id,
      category: item.category,
      title: item.title,
      content: item.content,
      shortSentence: item.shortSentence,
      wordList: parsedWords,
      sourceName: item.sourceName,
      sourceUrl: item.sourceUrl,
      publishedAt: null,
      fetchedAt: null,
      isLiveNews: false,
      isCachedNews: false,
      isSample: true,
      contentOriginLabel: isNewsCategory ? 'Sample Curated News' : 'Curated Knowledge',
    };
  });

  let merged = [...normalizedLive, ...normalizedCurated];

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    merged = merged.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.content.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.sourceName.toLowerCase().includes(q)
    );
  }

  return {
    items: merged,
    status: getNewsStatus(),
  };
}

function extractKeywords(text) {
  const words = (text || '')
    .replace(/[^a-zA-Z\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.toLowerCase())
    .filter((w) => w.length >= 5 && w.length <= 14);
  return [...new Set(words)].slice(0, 8);
}

let cronTask = null;

export function startNewsScheduler() {
  if (cronTask) return;
  const interval = Math.max(1, Math.min(59, env.newsRefreshMinutes || 10));
  // Run initial check without blocking startup
  refreshNewsCache(false).catch(() => {});

  cronTask = cron.schedule(`*/${interval} * * * *`, () => {
    refreshNewsCache(true).catch(() => {});
  });
}
