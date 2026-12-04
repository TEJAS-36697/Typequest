import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Play,
  Pause,
  RotateCcw,
  RefreshCw,
  Clock,
  Zap,
  Target,
  AlertTriangle,
  Newspaper,
  BookOpen,
  FileText,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { playTone } from '../lib/sound';
import { ResultSummaryModal } from '../components/ResultSummaryModal';
import type { CategoryInfo, ExercisePayload, SubmitResultResponse } from '../types';

type PracticeMode = 'quick' | 'sentence' | 'paragraph' | 'custom' | 'daily';

const QUICK_DURATIONS = [15, 30, 60, 120];
const SENTENCE_TIME_LIMIT = 45;

export function TypingTestPage() {
  const [searchParams] = useSearchParams();
  const { user, ensureSession, refreshUser } = useAuth();

  const initialMode = (searchParams.get('mode') as PracticeMode) || 'paragraph';
  const initialCategory = searchParams.get('category') || user?.profile?.preferredCategory || 'science-tech';
  const initialItemId = searchParams.get('itemId') || '';

  const [mode, setMode] = useState<PracticeMode>(
    ['quick', 'sentence', 'paragraph', 'custom', 'daily'].includes(initialMode) ? initialMode : 'paragraph'
  );
  const [quickDuration, setQuickDuration] = useState<number>(30);
  const [category, setCategory] = useState<string>(initialCategory);
  const [categories, setCategories] = useState<CategoryInfo[]>([]);

  const [exercise, setExercise] = useState<ExercisePayload | null>(null);
  const [customDraft, setCustomDraft] = useState(
    'TypeQuest empowers learners to build touch typing speed while reading meaningful technology, science, and current affairs passages.'
  );
  const [customConfirmed, setCustomConfirmed] = useState(false);

  const [targetText, setTargetText] = useState('');
  const [typedText, setTypedText] = useState('');
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [totalErrors, setTotalErrors] = useState(0);

  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'finished'>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [loadingExercise, setLoadingExercise] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [resultSummary, setResultSummary] = useState<SubmitResultResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const inputRef = useRef<HTMLInputElement>(null);
  const lastTickRef = useRef<number | null>(null);
  const submittedRef = useRef(false);

  const soundEnabled = user?.profile?.soundFeedback ?? true;
  const showLiveWpm = user?.profile?.liveWpm ?? true;
  const strictMode = user?.profile?.strictMode ?? false;

  useEffect(() => {
    api.knowledge
      .categories()
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  const loadExercise = useCallback(
    async (explicitItemId = '') => {
      if (mode === 'custom') {
        setLoadingExercise(false);
        return;
      }
      setLoadingExercise(true);
      setErrorMsg('');
      setResultSummary(null);
      setTypedText('');
      setTotalKeystrokes(0);
      setTotalErrors(0);
      setElapsedMs(0);
      setStatus('idle');
      submittedRef.current = false;

      try {
        const res = await api.knowledge.exercise({
          category: mode === 'daily' ? 'all' : category,
          mode: mode === 'quick' ? 'paragraph' : mode,
          itemId: explicitItemId || undefined,
          excludeId: exercise?.id,
        });
        setExercise(res.exercise);
        setTargetText(res.exercise.text);
      } catch (err: any) {
        setErrorMsg(err.message || 'Could not load typing exercise.');
      } finally {
        setLoadingExercise(false);
      }
    },
    [mode, category]
  );

  useEffect(() => {
    if (mode === 'custom') {
      setLoadingExercise(false);
      setResultSummary(null);
      if (!customConfirmed) {
        setTargetText(customDraft.trim());
      }
      return;
    }
    loadExercise(initialItemId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, category]);

  // Compute live metrics
  let correctChars = 0;
  let incorrectChars = 0;
  for (let i = 0; i < typedText.length; i++) {
    if (typedText[i] === targetText[i]) correctChars++;
    else incorrectChars++;
  }

  const timeSeconds = Math.max(0.5, elapsedMs / 1000);
  const minutes = timeSeconds / 60;
  const liveWpm = elapsedMs > 300 ? Number(((correctChars / 5) / minutes).toFixed(1)) : 0;
  const liveRawWpm = elapsedMs > 300 ? Number(((totalKeystrokes / 5) / minutes).toFixed(1)) : 0;
  const liveAccuracy =
    totalKeystrokes > 0
      ? Number((Math.max(0, ((totalKeystrokes - totalErrors) / totalKeystrokes) * 100)).toFixed(1))
      : 100;

  const isTimedDown = mode === 'quick' || mode === 'sentence';
  const maxDurationSeconds = mode === 'quick' ? quickDuration : mode === 'sentence' ? SENTENCE_TIME_LIMIT : 0;
  const remainingSeconds = isTimedDown ? Math.max(0, Math.ceil(maxDurationSeconds - elapsedMs / 1000)) : 0;

  const finishAndSubmit = useCallback(
    async (completedPassage: boolean, finalElapsedMs: number) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setStatus('finished');
      setSubmitting(true);

      const finalSeconds = Math.max(1, Number((finalElapsedMs / 1000).toFixed(1)));
      const finalMinutes = finalSeconds / 60;

      let finalCorrect = 0;
      let finalIncorrect = 0;
      for (let i = 0; i < typedText.length; i++) {
        if (typedText[i] === targetText[i]) finalCorrect++;
        else finalIncorrect++;
      }

      const finalWpm = Number(((finalCorrect / 5) / finalMinutes).toFixed(1));
      const finalRaw = Number(((Math.max(totalKeystrokes, typedText.length) / 5) / finalMinutes).toFixed(1));
      const denom = Math.max(1, totalKeystrokes, typedText.length);
      const finalAcc = Number(Math.max(0, Math.min(100, ((denom - totalErrors) / denom) * 100)).toFixed(1));

      try {
        await ensureSession();
        const sourceType =
          mode === 'custom'
            ? 'custom'
            : exercise?.isLiveNews
            ? 'live_news'
            : exercise?.isCachedNews
            ? 'cached_news'
            : 'curated';

        const res: SubmitResultResponse = await api.typing.submit({
          mode,
          category: mode === 'custom' ? 'custom' : exercise?.category || category,
          subMode: mode === 'quick' ? `${quickDuration}s` : mode,
          difficulty: 'standard',
          contentId: mode === 'custom' ? null : exercise?.id || null,
          sourceType,
          wpm: finalWpm,
          rawWpm: finalRaw,
          accuracy: finalAcc,
          correctChars: finalCorrect,
          incorrectChars: finalIncorrect,
          totalErrors,
          timeTakenSeconds: finalSeconds,
          completed: completedPassage || (mode === 'quick' && finalCorrect >= 20),
          withinTimeLimit: isTimedDown ? finalSeconds <= maxDurationSeconds : false,
        });

        setResultSummary(res);
        playTone(res.leveledUp ? 'levelup' : 'complete', soundEnabled);
        await refreshUser();
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to save typing result.');
      } finally {
        setSubmitting(false);
      }
    },
    [
      typedText,
      targetText,
      totalKeystrokes,
      totalErrors,
      ensureSession,
      mode,
      exercise,
      category,
      quickDuration,
      isTimedDown,
      maxDurationSeconds,
      soundEnabled,
      refreshUser,
    ]
  );

  // Timer loop
  useEffect(() => {
    if (status !== 'running') {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      const delta = lastTickRef.current ? now - lastTickRef.current : 100;
      lastTickRef.current = now;

      setElapsedMs((prev) => {
        const next = prev + delta;
        if (isTimedDown && next >= maxDurationSeconds * 1000) {
          window.clearInterval(interval);
          finishAndSubmit(false, maxDurationSeconds * 1000);
          return maxDurationSeconds * 1000;
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [status, isTimedDown, maxDurationSeconds, finishAndSubmit]);

  const handleResetSame = () => {
    setTypedText('');
    setTotalKeystrokes(0);
    setTotalErrors(0);
    setElapsedMs(0);
    setStatus('idle');
    setResultSummary(null);
    submittedRef.current = false;
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleKeyInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (status === 'finished' || status === 'paused' || !targetText) return;

    const nextVal = e.target.value;
    if (status === 'idle' && nextVal.length > 0) {
      setStatus('running');
    }

    // Backspace handling
    if (nextVal.length < typedText.length) {
      setTypedText(nextVal);
      return;
    }

    // Typing forward
    if (nextVal.length > targetText.length) return;

    const addedIdx = nextVal.length - 1;
    const typedChar = nextVal[addedIdx];
    const expectedChar = targetText[addedIdx];

    setTotalKeystrokes((prev) => prev + 1);
    if (typedChar !== expectedChar) {
      setTotalErrors((prev) => prev + 1);
      playTone('error', soundEnabled);
      if (strictMode) {
        // Strict mode blocks advancing on wrong character
        return;
      }
    }

    setTypedText(nextVal);

    if (nextVal.length === targetText.length) {
      finishAndSubmit(true, Math.max(500, elapsedMs));
    }
  };

  const handleApplyCustomText = () => {
    const cleaned = customDraft.replace(/\s+/g, ' ').trim();
    if (cleaned.length < 10) {
      setErrorMsg('Please enter at least 10 characters for custom practice.');
      return;
    }
    setErrorMsg('');
    setCustomConfirmed(true);
    setTargetText(cleaned);
    handleResetSame();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header & Mode Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Knowledge Typing Arena</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Build typing speed on meaningful real-world passages and earn XP.
          </p>
        </div>

        {/* Mode Selector */}
        <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {(
            [
              { id: 'quick', label: 'Quick Test' },
              { id: 'sentence', label: 'Sentence' },
              { id: 'paragraph', label: 'Paragraph' },
              { id: 'daily', label: 'Daily Quest' },
              { id: 'custom', label: 'Custom' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setCustomConfirmed(false);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                mode === m.id
                  ? 'bg-gradient-to-r from-cyan-500 to-violet-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-options Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-4">
        <div className="flex flex-wrap items-center gap-3">
          {mode === 'quick' && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500 mr-1">Timer:</span>
              {QUICK_DURATIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setQuickDuration(sec);
                    handleResetSame();
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold ${
                    quickDuration === sec
                      ? 'bg-cyan-500/20 text-cyan-500 ring-1 ring-cyan-500/40'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          )}

          {mode !== 'custom' && mode !== 'daily' && (
            <div className="flex items-center gap-2">
              <label htmlFor="practice-category" className="text-xs font-semibold text-slate-500">
                Topic:
              </label>
              <select
                id="practice-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {mode === 'daily' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-500 text-xs font-bold">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              Today&apos;s Daily Knowledge Challenge (+10 Bonus XP)
            </span>
          )}
        </div>

        {/* Live Metrics HUD */}
        <div className="flex items-center gap-4 text-xs sm:text-sm font-mono">
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-500" aria-hidden="true" />
            <span className="font-bold">
              {isTimedDown ? `${remainingSeconds}s` : `${(elapsedMs / 1000).toFixed(1)}s`}
            </span>
          </div>
          {showLiveWpm && (
            <div className="flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-cyan-500" aria-hidden="true" />
              <span className="font-bold text-cyan-500">{liveWpm} WPM</span>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <Target className="w-4 h-4 text-emerald-500" aria-hidden="true" />
            <span className="font-bold text-emerald-500">{liveAccuracy}%</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-rose-500">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            <span className="font-bold">{totalErrors} err</span>
          </div>
        </div>
      </div>

      {/* Custom Text Editor */}
      {mode === 'custom' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-4 space-y-3">
          <label htmlFor="custom-practice-text" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            Paste Your Own Practice Text
          </label>
          <textarea
            id="custom-practice-text"
            rows={3}
            value={customDraft}
            onChange={(e) => setCustomDraft(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 text-sm font-mono"
            placeholder="Paste notes, code explanations, or study material..."
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500">
              Custom practice XP is capped at 35 XP per run to keep leaderboards fair.
            </span>
            <button
              type="button"
              onClick={handleApplyCustomText}
              className="px-4 py-2 rounded-xl bg-cyan-500 text-white text-xs font-bold hover:bg-cyan-600 transition-colors"
            >
              Load Custom Text
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm">
          {errorMsg}
        </div>
      )}

      {/* Result View or Typing Box */}
      {resultSummary ? (
        <ResultSummaryModal
          summary={resultSummary}
          onRetry={handleResetSame}
          onNext={() => (mode === 'custom' ? handleResetSame() : loadExercise())}
        />
      ) : (
        <section
          aria-label="Typing Prompt Area"
          onClick={() => inputRef.current?.focus()}
          className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-6 sm:p-8 shadow-xl space-y-5 cursor-text"
        >
          {/* Source Attribution Banner */}
          {mode !== 'custom' && exercise && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
              <div className="flex items-center gap-2.5">
                {exercise.isLiveNews ? (
                  <Newspaper className="w-4 h-4 text-cyan-500" aria-hidden="true" />
                ) : (
                  <BookOpen className="w-4 h-4 text-violet-500" aria-hidden="true" />
                )}
                <h2 className="font-bold text-sm sm:text-base">{exercise.title}</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span
                  className={`px-2.5 py-0.5 rounded-full font-semibold ${
                    exercise.isLiveNews
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {exercise.contentOriginLabel}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  Source: {exercise.sourceName}
                  {exercise.publishedAt ? ` • ${new Date(exercise.publishedAt).toLocaleDateString()}` : ''}
                </span>
                {exercise.sourceUrl && (
                  <a
                    href={exercise.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-cyan-500 hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Read <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          )}

          {mode === 'custom' && (
            <div className="flex items-center gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800/80 text-xs font-semibold text-slate-500">
              <FileText className="w-4 h-4 text-cyan-500" aria-hidden="true" />
              <span>Custom Practice Passage</span>
            </div>
          )}

          {/* Hidden real input that drives typing reliably across desktop/mobile */}
          <label htmlFor="typing-hidden-input" className="visually-hidden">
            Type the passage shown on screen
          </label>
          <input
            ref={inputRef}
            id="typing-hidden-input"
            type="text"
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            value={typedText}
            onChange={handleKeyInputChange}
            disabled={loadingExercise || status === 'paused' || status === 'finished'}
            className="visually-hidden"
          />

          {/* Passage Character Display */}
          {loadingExercise ? (
            <div className="py-12 text-center text-sm text-slate-500 animate-pulse">
              Loading knowledge passage...
            </div>
          ) : (
            <div
              className={`relative rounded-2xl bg-slate-50 dark:bg-slate-950/75 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 font-mono text-lg sm:text-xl leading-relaxed tracking-wide select-none transition-opacity ${
                status === 'paused' ? 'opacity-25 blur-sm' : 'opacity-100'
              }`}
            >
              {targetText.split('').map((char, idx) => {
                const isTyped = idx < typedText.length;
                const isCurrent = idx === typedText.length;
                const isCorrect = isTyped && typedText[idx] === char;

                let cls = 'text-slate-400 dark:text-slate-500';
                if (isTyped) {
                  cls = isCorrect
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-500 bg-rose-500/20 rounded';
                } else if (isCurrent) {
                  cls = 'text-slate-900 dark:text-white bg-cyan-500/25 border-b-2 border-cyan-400 rounded-sm';
                }

                return (
                  <span key={idx} className={cls}>
                    {char}
                  </span>
                );
              })}

              {status === 'paused' && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-sans font-bold">
                    Paused — Click Resume to continue
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Progress bar + Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-3 flex-1 min-w-[180px]">
              <div className="h-2 flex-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 transition-all duration-150"
                  style={{
                    width: targetText.length ? `${Math.round((typedText.length / targetText.length) * 100)}%` : '0%',
                  }}
                />
              </div>
              <span className="text-xs font-mono text-slate-500">
                {typedText.length}/{targetText.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {status === 'running' || status === 'paused' ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setStatus((s) => (s === 'running' ? 'paused' : 'running'));
                    setTimeout(() => inputRef.current?.focus(), 50);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {status === 'paused' ? (
                    <>
                      <Play className="w-3.5 h-3.5 text-emerald-500" /> Resume
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5 text-amber-500" /> Pause
                    </>
                  )}
                </button>
              ) : null}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleResetSame();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Restart
              </button>

              {mode !== 'custom' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    loadExercise();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold hover:bg-slate-700"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  New Passage
                </button>
              )}
            </div>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Tip: Click anywhere in the passage box and start typing. Timer starts automatically on your first keystroke.
            {submitting ? ' Saving your progress...' : ''}
          </p>
        </section>
      )}
    </div>
  );
}
