import express from 'express';
import { CATEGORIES } from '../config/gamification.js';
import {
  getKnowledgeFeed,
  getNewsStatus,
  refreshNewsCache,
} from '../services/newsService.js';

const router = express.Router();

router.get('/categories', (_req, res) => {
  res.json({
    categories: CATEGORIES,
    status: getNewsStatus(),
  });
});

router.get('/items', async (req, res, next) => {
  try {
    const { category = 'all', type = 'all', search = '' } = req.query;
    const data = await getKnowledgeFeed({
      category: String(category),
      type: String(type),
      search: String(search),
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/exercise', async (req, res, next) => {
  try {
    const {
      category = 'all',
      mode = 'paragraph',
      difficulty = 'sentence',
      itemId = '',
      excludeId = '',
    } = req.query;

    const effectiveCategory = mode === 'daily' ? 'all' : String(category);
    const { items, status } = await getKnowledgeFeed({ category: effectiveCategory });

    if (items.length === 0) {
      return res.status(404).json({ error: 'No knowledge items available for this category.' });
    }

    let chosen = null;

    if (itemId) {
      chosen = items.find((i) => i.id === String(itemId)) || null;
    }

    if (!chosen && mode === 'daily') {
      // Deterministic daily item based on YYYY-MM-DD
      const dateStr = new Date().toISOString().slice(0, 10);
      let hash = 0;
      for (let i = 0; i < dateStr.length; i++) {
        hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
      }
      chosen = items[hash % items.length];
    }

    if (!chosen) {
      const pool = excludeId && items.length > 1 ? items.filter((i) => i.id !== String(excludeId)) : items;
      chosen = pool[Math.floor(Math.random() * pool.length)];
    }

    // Build target text according to mode/difficulty
    let targetText = chosen.content;
    if (mode === 'sentence') {
      targetText = chosen.shortSentence || chosen.content.split('. ')[0] + '.';
    } else if (mode === 'eyes-free') {
      if (difficulty === 'word') {
        const words = chosen.wordList && chosen.wordList.length > 0
          ? chosen.wordList
          : chosen.shortSentence.replace(/[^a-zA-Z\s]/g, '').split(/\s+/).filter((w) => w.length >= 4);
        const picked = [];
        const count = Math.min(3, Math.max(1, words.length));
        const shuffled = [...words].sort(() => Math.random() - 0.5);
        for (let i = 0; i < count; i++) picked.push(shuffled[i]);
        targetText = picked.join(' ');
      } else if (difficulty === 'sentence') {
        targetText = chosen.shortSentence || chosen.content.split('. ')[0] + '.';
      } else {
        targetText = chosen.content;
      }
    }

    res.json({
      exercise: {
        id: chosen.id,
        category: chosen.category,
        title: chosen.title,
        text: targetText,
        sourceName: chosen.sourceName,
        sourceUrl: chosen.sourceUrl,
        publishedAt: chosen.publishedAt,
        isLiveNews: chosen.isLiveNews,
        isCachedNews: chosen.isCachedNews,
        isSample: chosen.isSample,
        contentOriginLabel: chosen.contentOriginLabel,
      },
      status,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', async (_req, res, next) => {
  try {
    const status = await refreshNewsCache(true);
    const feed = await getKnowledgeFeed();
    res.json({
      status,
      totalItems: feed.items.length,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
