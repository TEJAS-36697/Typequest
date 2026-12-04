import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Headphones,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  SkipForward,
  CheckCircle2,
  EyeOff,
  Clock,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { playTone } from '../lib/sound';
import { ResultSummaryModal } from '../components/ResultSummaryModal';
import type { CategoryInfo, ExercisePayload, SubmitResultResponse } from '../types';

type Difficulty = 'word' | 'sentence' | 'paragraph';

const SPEED_OPTIONS = [0.6, 0.75, 0.9, 1.0, 1.25, 1.5];

export function EyesFreePage() {
  const { user, ensureSession, refreshUser } = useAuth();

  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [difficulty, setDifficulty] = useState<Difficulty>('sentence');
  const [category, setCategory] = useState<string>(user?.profile?.preferredCategory || 'all');
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [speed, setSpeed] = useState<number>(user?.profile?.speechSpeed || 1.0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>(user?.profile?.speechVoice || '');
  const [audioFeedback, setAudioFeedback] = useState<boolean>(user?.profile?.soundFeedback ?? true);

  const [exercise, setExercise] = useState<ExercisePayload | null>(null);
  const [loading, setLoading] = useState(true);

  const [speechState, setSpeechState] = useState<'idle' | 'speaking' | 'paused' | 'completed'>('idle');
  const [challengeActive, setChallengeActive] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const [typedInput, setTypedInput] = useState('');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [replayCount, setReplayCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [resultSummary, setResultSummary] = useState<SubmitResultResponse | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastTickRef = useRef<number | null>(null);
  const prevLenRef = useRef(0);

  // Load available SpeechSynthesis voices
  useEffect(() => {
    if (!speechSupported) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      const englishOrAll = list.filter((v) => v.lang.startsWith('en'));
      const finalVoices = englishOrAll.length > 0 ? englishOrAll : list;
      setVoices(finalVoices);
      if (!selectedVoiceURI && finalVoices.length > 0) {
        const preferred = finalVoices.find((v) => v.default) || finalVoices[0];
        setSelectedVoiceURI(preferred.voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.cancel();
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [speechSupported, selectedVoiceURI]);

  useEffect(() => {
    api.knowledge
      .categories()
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  const stopSpeech = useCallback(() => {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeechState('idle');
  }, [speechSupported]);

  const loadNewExercise = useCallback(async () => {
    stopSpeech();
    setLoading(true);
    setErrorMsg('');
    setRevealed(false);
    setResultSummary(null);
    setChallengeActive(false);
    setTypedInput('');
    prevLenRef.current = 0;
    setElapsedMs(0);
    setReplayCount(0);

    try {
      const res = await api.knowledge.exercise({
        mode: 'eyes-free',
        difficulty,
        category,
        excludeId: exercise?.id,
      });
      setExercise(res.exercise);
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to fetch Eyes-Free audio exercise.');
    } finally {
      setLoading(false);
    }
  }, [difficulty, category, stopSpeech]);

  useEffect(() => {
    loadNewExercise();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [difficulty, category]);

  // Timer ticks while challenge is active and not yet revealed
  useEffect(() => {
    if (!challengeActive || revealed) {
      lastTickRef.current = null;
      return;
    }
    lastTickRef.current = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = lastTickRef.current ? now - lastTickRef.current : 100;
      lastTickRef.current = now;
      setElapsedMs((prev) => prev + delta);
    }, 100);
    return () => window.clearInterval(timer);
  }, [challengeActive, revealed]);

  const speakCurrentExercise = useCallback(() => {
    if (!exercise || !speechSupported) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(exercise.text);
    utterance.rate = speed;
    const chosenVoice = voices.find((v) => v.voiceURI === selectedVoiceURI);
    if (chosenVoice) utterance.voice = chosenVoice;

    utterance.onstart = () => setSpeechState('speaking');
    utterance.onend = () => setSpeechState('completed');
    utterance.onerror = () => setSpeechState('idle');

    setChallengeActive(true);
    setReplayCount((c) => c + 1);
    window.speechSynthesis.speak(utterance);
    setTimeout(() => inputRef.current?.focus(), 60);
  }, [exercise, speechSupported, speed, voices, selectedVoiceURI]);

  const handlePauseResume = () => {
    if (!speechSupported) return;
    if (speechState === 'speaking') {
      window.speechSynthesis.pause();
      setSpeechState('paused');
    } else if (speechState === 'paused') {
      window.speechSynthesis.resume();
      setSpeechState('speaking');
    }
  };

  // Optional audio feedback while typing blindly (never reveals text!)
  const handleBlindInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (revealed || !exercise) return;
    const val = e.target.value;
    if (!challengeActive && val.length > 0) {
      setChallengeActive(true);
    }

    if (audioFeedback && val.length > prevLenRef.current) {
      const idx = val.length - 1;
      if (idx < exercise.text.length && val[idx] === exercise.text[idx]) {
        playTone('correct', true);
      } else {
        playTone('error', true);
      }
    }

    prevLenRef.current = val.length;
    setTypedInput(val);
  };

  // Keyboard shortcut: Ctrl+Space to replay audio
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.code === 'Space' && !revealed) {
        e.preventDefault();
        speakCurrentExercise();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [speakCurrentExercise, revealed]);

  const handleEndAndEvaluate = async () => {
    if (!exercise || revealed) return;
    stopSpeech();
    setRevealed(true);
    setChallengeActive(false);

    const target = exercise.text;
    const typed = typedInput.trimEnd();
    const maxLen = Math.max(target.length, typed.length);
    let correctChars = 0;
    let incorrectChars = 0;

    for (let i = 0; i < maxLen; i++) {
      if (i < typed.length && i < target.length && typed[i] === target[i]) {
        correctChars++;
      } else if (i < typed.length || i < target.length) {
        incorrectChars++;
      }
    }

    const totalErrors = incorrectChars;
    const accuracy = maxLen > 0 ? Number(((correctChars / maxLen) * 100).toFixed(1)) : 0;
    const seconds = Math.max(1, Number((elapsedMs / 1000).toFixed(1)));
    const minutes = seconds / 60;
    const wpm = Number(((correctChars / 5) / minutes).toFixed(1));
    const rawWpm = Number(((typed.length / 5) / minutes).toFixed(1));
    const completedSuccessfully = accuracy >= 60 && correctChars >= Math.min(4, target.length);

    try {
      await ensureSession();
      const res: SubmitResultResponse = await api.typing.submit({
        mode: 'eyes-free',
        category: exercise.category,
        subMode: difficulty,
        difficulty,
        contentId: exercise.id,
        sourceType: exercise.isLiveNews ? 'live_news' : 'curated',
        wpm,
        rawWpm,
        accuracy,
        correctChars,
        incorrectChars,
        totalErrors,
        timeTakenSeconds: seconds,
        completed: completedSuccessfully,
        withinTimeLimit: false,
      });

      setResultSummary(res);
      playTone(res.leveledUp ? 'levelup' : 'complete', audioFeedback);
      await refreshUser();
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not save Eyes-Free challenge result.');
    }
  };

  // Progress estimate without leaking target length details beyond rough progress percentage
  const approxProgressPct =
    exercise && exercise.text.length > 0
      ? Math.min(100, Math.round((typedInput.length / exercise.text.length) * 100))
      : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Minimalist Focus Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-400 text-xs font-bold uppercase tracking-wider">
          <Headphones className="w-4 h-4" aria-hidden="true" />
          <span>EYES-FREE MODE – Listen. Remember. Type.</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Blind Audio Memory Training</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
          The passage stays completely hidden while active. Listen closely, retain the phrasing, and type purely from
          memory and keyboard coordination.
        </p>
      </div>

      {!speechSupported && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3 text-sm text-amber-400"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-bold">Web Speech Synthesis is not supported in this browser.</p>
            <p className="text-xs mt-1">
              Please open TypeQuest in a modern desktop or mobile browser such as Chrome, Edge, or Safari to use
              text-to-speech audio playback.
            </p>
          </div>
        </div>
      )}

      {/* Configuration Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label htmlFor="ef-difficulty" className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Difficulty
          </label>
          <select
            id="ef-difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold"
          >
            <option value="word">Words (Short Recall)</option>
            <option value="sentence">Sentence (Balanced)</option>
            <option value="paragraph">Paragraph (Deep Memory)</option>
          </select>
        </div>

        <div>
          <label htmlFor="ef-category" className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Topic
          </label>
          <select
            id="ef-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold"
          >
            <option value="all">All Knowledge Topics</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ef-speed" className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Speech Speed
          </label>
          <select
            id="ef-speed"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold"
          >
            {SPEED_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}x Speed
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ef-voice" className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            System Voice
          </label>
          <select
            id="ef-voice"
            value={selectedVoiceURI}
            onChange={(e) => setSelectedVoiceURI(e.target.value)}
            disabled={!speechSupported || voices.length === 0}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold truncate"
          >
            {voices.length === 0 ? (
              <option value="">Default System Voice</option>
            ) : (
              voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm">
          {errorMsg}
        </div>
      )}

      {/* Main Blind Typing Workspace */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-6 sm:p-8 shadow-2xl space-y-6">
        {/* Blind Shield Indicator — NO target text rendered anywhere while hidden */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                speechState === 'speaking'
                  ? 'bg-teal-500/20 text-teal-400 animate-pulse'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
              }`}
            >
              {revealed ? <Sparkles className="w-5 h-5 text-amber-400" /> : <EyeOff className="w-5 h-5" />}
            </div>
            <div>
              <p className="text-sm font-bold">
                {revealed
                  ? 'Challenge Revealed'
                  : speechState === 'speaking'
                  ? 'Speaking audio prompt...'
                  : speechState === 'paused'
                  ? 'Audio paused'
                  : 'Target text is hidden'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {exercise ? `Topic: ${exercise.category}` : 'Loading...'} • Replays: {replayCount}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setAudioFeedback((f) => !f)}
              aria-pressed={audioFeedback}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            >
              {audioFeedback ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-teal-400" /> Key Chimes On
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" /> Key Chimes Off
                </>
              )}
            </button>

            <div className="flex items-center gap-1.5 font-mono text-sm font-bold text-amber-500">
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>{(elapsedMs / 1000).toFixed(1)}s</span>
            </div>
          </div>
        </div>

        {/* Audio Control Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={loading || !speechSupported || revealed}
            onClick={speakCurrentExercise}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-600 text-white text-xs font-bold shadow-lg shadow-teal-500/20 disabled:opacity-50"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>{replayCount === 0 ? 'Start Audio' : 'Replay Audio'}</span>
          </button>

          <button
            type="button"
            disabled={speechState !== 'speaking' && speechState !== 'paused'}
            onClick={handlePauseResume}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold disabled:opacity-40"
          >
            <Pause className="w-4 h-4" aria-hidden="true" />
            <span>{speechState === 'paused' ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            type="button"
            disabled={loading || !speechSupported || revealed}
            onClick={speakCurrentExercise}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold disabled:opacity-40"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Replay (Ctrl+Space)</span>
          </button>

          <button
            type="button"
            onClick={loadNewExercise}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 ml-auto"
          >
            <SkipForward className="w-4 h-4" aria-hidden="true" />
            <span>Next Exercise</span>
          </button>
        </div>

        {/* Typing Input Area */}
        <div>
          <label htmlFor="eyes-free-textarea" className="block text-xs font-semibold text-slate-500 mb-2">
            Type what you hear (target text remains hidden until you finish):
          </label>
          <textarea
            ref={inputRef}
            id="eyes-free-textarea"
            rows={difficulty === 'word' ? 2 : difficulty === 'sentence' ? 3 : 5}
            value={typedInput}
            onChange={handleBlindInputChange}
            disabled={loading || revealed}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Click 'Start Audio' and type from memory..."
            className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/80 p-4 font-mono text-base sm:text-lg leading-relaxed focus:border-teal-500"
          />
        </div>

        {/* Blind Progress Indicator & Submit */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-[200px]">
            <div className="h-2 flex-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-400 to-cyan-500 transition-all duration-150"
                style={{ width: `${approxProgressPct}%` }}
              />
            </div>
            <span className="text-xs font-mono text-slate-500">{approxProgressPct}% est.</span>
          </div>

          {!revealed && (
            <button
              type="button"
              disabled={loading || typedInput.trim().length === 0}
              onClick={handleEndAndEvaluate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-xs sm:text-sm font-bold shadow-lg disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>End Challenge &amp; Reveal</span>
            </button>
          )}
        </div>

        {/* Post-Completion Reveal & Character Comparison */}
        {revealed && exercise && (
          <div className="rounded-2xl border border-teal-500/30 bg-slate-50 dark:bg-slate-900/70 p-5 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-teal-400">
              Original Spoken Text Revealed
            </h2>
            <p className="font-mono text-sm sm:text-base leading-relaxed p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              {exercise.text}
            </p>
            <div>
              <p className="text-xs font-bold text-slate-500 mb-1.5">Your Typed Comparison:</p>
              <div className="font-mono text-sm sm:text-base leading-relaxed p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                {exercise.text.split('').map((ch, i) => {
                  const typedCh = typedInput[i];
                  if (typedCh === undefined) {
                    return (
                      <span key={i} className="text-amber-500 bg-amber-500/15">
                        {ch}
                      </span>
                    );
                  }
                  if (typedCh === ch) {
                    return (
                      <span key={i} className="text-emerald-500">
                        {typedCh}
                      </span>
                    );
                  }
                  return (
                    <span key={i} className="text-rose-500 bg-rose-500/20 underline">
                      {typedCh}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {resultSummary && (
        <ResultSummaryModal
          summary={resultSummary}
          onRetry={loadNewExercise}
          onNext={loadNewExercise}
          nextLabel="Next Audio Challenge"
        />
      )}
    </div>
  );
}
