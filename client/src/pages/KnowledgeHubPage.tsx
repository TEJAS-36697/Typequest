import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Newspaper,
  RefreshCw,
  Search,
  ExternalLink,
  Keyboard,
  Clock,
  Info,
} from 'lucide-react';
import { api } from '../lib/api';
import type { CategoryInfo, KnowledgeItem, NewsStatus } from '../types';

export function KnowledgeHubPage() {
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [status, setStatus] = useState<NewsStatus | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'news' | 'gk'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.knowledge
      .categories()
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.knowledge.items({
        category: selectedCategory,
        type: typeFilter,
        search,
      });
      setItems(res.items);
      setStatus(res.status);
    } catch (err: any) {
      setError(err.message || 'Failed to load knowledge feed.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, typeFilter, search]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Automatic 10-minute client poll to reflect background news refreshes
  useEffect(() => {
    const id = window.setInterval(() => {
      fetchItems();
    }, 10 * 60 * 1000);
    return () => window.clearInterval(id);
  }, [fetchItems]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await api.knowledge.refresh();
      await fetchItems();
    } catch (err: any) {
      setError(err.message || 'Refresh failed.');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Knowledge Hub</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Browse current affairs, technology updates, and curated GK passages—practice any article with one click.
          </p>
        </div>

        <button
          type="button"
          onClick={handleManualRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold hover:bg-slate-700 disabled:opacity-60 self-start md:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{refreshing ? 'Refreshing...' : 'Refresh News Feed'}</span>
        </button>
      </div>

      {/* Honest Provider Status Banner */}
      {status && (
        <div
          className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
            status.status === 'live'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
          }`}
        >
          <div className="flex items-start sm:items-center gap-2.5">
            <Info className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <div>
              <span className="font-bold mr-1.5">
                {status.status === 'live'
                  ? 'Live News Feed Active:'
                  : status.status === 'cached'
                  ? 'Cached News Mode:'
                  : 'Curated Fallback Active:'}
              </span>
              <span>{status.message}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[11px] shrink-0 opacity-85">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Auto-refresh: {status.refreshIntervalMinutes}m
              {status.lastRefreshAt ? ` • Checked ${new Date(status.lastRefreshAt).toLocaleTimeString()}` : ''}
            </span>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <div className="flex gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 self-start">
            {(
              [
                { id: 'all', label: 'All Content' },
                { id: 'news', label: 'News & Affairs' },
                { id: 'gk', label: 'Curated GK & CS' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTypeFilter(t.id);
                  setSelectedCategory('all');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  typeFilter === t.id
                    ? 'bg-white dark:bg-slate-800 text-cyan-500 shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <label htmlFor="knowledge-search" className="visually-hidden">
              Search knowledge articles
            </label>
            <input
              id="knowledge-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topics, facts, news..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              selectedCategory === 'all'
                ? 'bg-cyan-500 text-white border-cyan-500'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500/40'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-cyan-500 text-white border-cyan-500'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500/40'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm">
          {error}
        </div>
      )}

      {/* Articles Grid */}
      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-52 rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
          No articles matched your filter. Try clearing the search query or selecting another category.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-5 flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition-colors shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-500 font-bold">
                    {item.isLiveNews ? (
                      <Newspaper className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <BookOpen className="w-3 h-3" aria-hidden="true" />
                    )}
                    {categories.find((c) => c.id === item.category)?.label || item.category}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      item.isLiveNews
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.contentOriginLabel}
                  </span>
                </div>

                <h2 className="font-bold text-base leading-snug">{item.title}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-4">
                  {item.content}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 space-y-3">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="truncate">{item.sourceName}</span>
                  {item.publishedAt && (
                    <span className="shrink-0 font-mono">
                      {new Date(item.publishedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={`/practice?mode=paragraph&category=${encodeURIComponent(item.category)}&itemId=${encodeURIComponent(
                      item.id
                    )}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-xs font-bold hover:opacity-95"
                  >
                    <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
                    Practice Typing This
                  </Link>
                  {item.sourceUrl && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Read source for ${item.title}`}
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-cyan-500"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
