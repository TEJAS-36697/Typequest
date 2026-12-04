import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Keyboard,
  Newspaper,
  Trophy,
  Headphones,
  ArrowRight,
  Sparkles,
  Zap,
  ShieldCheck,
  Flame,
  Award,
  Layers,
} from 'lucide-react';

export function LandingPage() {
  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="relative pt-14 pb-20 sm:pt-20 sm:pb-28 px-4 sm:px-6">
        <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
          <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-gradient-to-r from-cyan-500/15 via-teal-400/10 to-violet-600/20 blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-600 dark:text-cyan-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Type. Learn. Level Up.</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
              Master Typing Speed While{' '}
              <span className="bg-gradient-to-r from-cyan-400 via-teal-400 to-violet-500 bg-clip-text text-transparent">
                Learning Real Knowledge
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Say goodbye to meaningless random drills. Practice with live world news, computer science concepts, and
              general knowledge—earn XP, unlock medals, and train memory with <strong>Eyes-Free Audio Mode</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/practice"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white font-bold text-sm shadow-xl shadow-cyan-500/25 hover:opacity-95 transition-all"
              >
                <Keyboard className="w-5 h-5" aria-hidden="true" />
                <span>Start Typing</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <Link
                to="/eyes-free"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 font-bold text-sm hover:border-cyan-500/50 transition-colors"
              >
                <Headphones className="w-5 h-5 text-teal-400" aria-hidden="true" />
                <span>Try Eyes-Free Mode</span>
              </Link>

              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-3.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-cyan-500 transition-colors"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg">
              <div>
                <p className="text-2xl font-extrabold font-mono text-cyan-500">8</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Knowledge Categories</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold font-mono text-violet-500">10+</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Unlockable Medals</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold font-mono text-emerald-500">6</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Practice Modes</p>
              </div>
            </div>
          </motion.div>

          {/* Interactive Preview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0f1626]/95 p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-500 text-xs font-semibold">
                  Computer Science • Paragraph
                </span>
                <span className="text-xs font-mono text-slate-500">74 WPM • 98.8% ACC</span>
              </div>

              <div className="rounded-2xl bg-slate-100 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 p-4 font-mono text-sm leading-relaxed">
                <span className="text-emerald-500">Binary search halves the remaining search space </span>
                <span className="bg-cyan-500/20 text-cyan-400 border-b-2 border-cyan-400">o</span>
                <span className="text-slate-400">
                  n every comparison, completing a million-item lookup in at most twenty steps.
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Level 12 • Professional</span>
                    <Zap className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 mt-2 overflow-hidden">
                    <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-cyan-500 to-violet-500" />
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-500/15 text-teal-400 flex items-center justify-center shrink-0">
                    <Headphones className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-bold">Eyes-Free Mode</p>
                    <p className="text-[11px] text-slate-500">Listen. Remember. Type.</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Three Core Features */}
      <section className="py-16 px-4 sm:px-6 bg-slate-100/70 dark:bg-slate-900/40 border-y border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold">Three Differentiating Pillars</h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2">
              Engineered to combine real-world awareness, game psychology, and auditory-motor training.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <article className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-7 space-y-4 shadow-lg">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 text-cyan-500 flex items-center justify-center">
                <Newspaper className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-bold">Real-World Knowledge Typing</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Practice across 8 rich domains—Breaking News, Indian Current Affairs, World News, Science & Tech,
                History, Education, and Computer Science—with live news caching and verified GK fallback.
              </p>
              <Link to="/knowledge" className="inline-flex items-center gap-1 text-xs font-bold text-cyan-500 hover:underline">
                Explore Knowledge Hub <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </article>

            <article className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-7 space-y-4 shadow-lg">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/15 text-violet-500 flex items-center justify-center">
                <Trophy className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-bold">Gamified XP, Levels & Medals</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Earn XP for accurate keystrokes, climb from Beginner to Legend (Level 50+), maintain daily streaks,
                complete daily quests, unlock 10 achievement medals, and compete on global leaderboards.
              </p>
              <Link to="/achievements" className="inline-flex items-center gap-1 text-xs font-bold text-violet-500 hover:underline">
                View All Medals <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </article>

            <article className="rounded-3xl border border-teal-500/30 bg-gradient-to-br from-white to-teal-500/5 dark:from-[#0f1626] dark:to-teal-950/20 p-7 space-y-4 shadow-lg">
              <div className="w-12 h-12 rounded-2xl bg-teal-500/15 text-teal-400 flex items-center justify-center">
                <Headphones className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-bold">Eyes-Free Audio Typing</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Listen. Remember. Type. Text-to-speech reads words, sentences, or paragraphs aloud while keeping the
                original text hidden—sharpening listening focus, short-term memory, and true touch typing.
              </p>
              <Link to="/eyes-free" className="inline-flex items-center gap-1 text-xs font-bold text-teal-400 hover:underline">
                Launch Eyes-Free Mode <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-6">
            <h2 className="text-3xl font-extrabold">How TypeQuest Works</h2>
            <ol className="space-y-4">
              {[
                {
                  step: '01',
                  title: 'Choose Mode & Topic',
                  desc: 'Pick Quick Timed (15s–120s), Sentence, Paragraph, Custom Text, Daily Challenge, or Eyes-Free Audio Mode across 8 curated knowledge domains.',
                  icon: Layers,
                },
                {
                  step: '02',
                  title: 'Type With Real-Time Precision',
                  desc: 'Get instant character-by-character feedback, live WPM (standard 5-char words), accuracy tracking, or blind speech dictation.',
                  icon: Zap,
                },
                {
                  step: '03',
                  title: 'Earn XP, Unlock Medals & Rank Up',
                  desc: 'Every session saves persistently to your profile, updates your daily streak, unlocks achievements, and moves you up the weekly and all-time leaderboards.',
                  icon: Award,
                },
              ].map((item) => (
                <li
                  key={item.step}
                  className="flex gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626]"
                >
                  <span className="font-mono font-extrabold text-lg text-cyan-500">{item.step}</span>
                  <div>
                    <h3 className="font-bold text-base">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">{item.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Gamification Preview */}
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1626] p-6 sm:p-8 shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-500" aria-hidden="true" />
                Progression Ladder
              </h3>
              <span className="text-xs text-slate-500">Level 1 → Level 50+</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              {[
                { rank: 'Beginner', lv: 'Lv 1', color: 'text-slate-400' },
                { rank: 'Typist', lv: 'Lv 5–9', color: 'text-cyan-400' },
                { rank: 'Expert', lv: 'Lv 20–29', color: 'text-violet-400' },
                { rank: 'Legend', lv: 'Lv 50+', color: 'text-amber-400' },
              ].map((tier) => (
                <div
                  key={tier.rank}
                  className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3"
                >
                  <p className={`text-sm font-extrabold ${tier.color}`}>{tier.rank}</p>
                  <p className="text-[11px] font-mono text-slate-500 mt-0.5">{tier.lv}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-500">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                Instant Guest Access + Full Account Sync
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Start typing immediately with zero friction. Your progress persists automatically in the database, and
                you can upgrade to a registered account anytime without losing a single XP point.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-8 px-4 sm:px-6 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-semibold text-slate-700 dark:text-slate-300">
            TypeQuest — Gamified Knowledge-Based Typing & Eyes-Free Audio Training
          </p>
          <div className="flex items-center gap-4">
            <Link to="/practice" className="hover:text-cyan-500">Typing Practice</Link>
            <Link to="/eyes-free" className="hover:text-cyan-500">Eyes-Free Mode</Link>
            <Link to="/knowledge" className="hover:text-cyan-500">Knowledge Hub</Link>
            <Link to="/leaderboard" className="hover:text-cyan-500">Leaderboard</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
