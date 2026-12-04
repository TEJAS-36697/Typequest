# TypeQuest — Type. Learn. Level Up.

**A Gamified, Knowledge-Based Typing Practice Platform with Eyes-Free Audio Typing Mode**

TypeQuest replaces meaningless random typing drills with real-world news, current affairs, science, computer science, and general knowledge passages—paired with a full XP/level/medal gamification engine and an innovative blind audio dictation mode.

---

## Core Features

### 1. Real-World Knowledge-Based Typing
- **8 Content Categories**: Breaking News, Indian Current Affairs, World News, Science and Technology, General Knowledge, History and Geography, Education, and Computer Science.
- **Configurable News Provider Backend**: Supports `newsapi` (NewsAPI.org), `gnews` (GNews.io), or `curated` mode through a protected backend proxy (`server/src/services/newsService.js`).
- **Periodic Auto-Refresh & Manual Refresh**: Background scheduler refreshes cached news every 10 minutes (`node-cron`), plus an instant manual refresh button in the Knowledge Hub.
- **Honest Curated Fallback**: When no API key is configured or the external API is unavailable, TypeQuest automatically falls back to a rich curated GK & sample archive and clearly labels content as curated/sample rather than fabricating live news or fake dates.

### 2. Gamification & Progression System
- **XP Engine (`server/src/config/gamification.js`)**:
  - 1 XP per 10 correctly typed characters
  - +5 XP exercise completion bonus (with minimum character & anti-farming safeguards)
  - +5 XP for >95% accuracy; +10 XP for >98% accuracy
  - Additional bonuses for beating timed modes, daily streaks, daily challenges, and Eyes-Free mode
- **Progressive Level Ladder**: Beginner (Lv 1) → Novice (Lv 2–4) → Typist (Lv 5–9) → Professional (Lv 10–19) → Expert (Lv 20–29) → Master (Lv 30–49) → Legend (Lv 50+), with animated progress bars and level-up banners.
- **10 Unlockable Medals**: First Step, Speed Starter (30 WPM), Speed Demon (60 WPM), Accuracy Master (98%), Perfect Typist (100%), Knowledge Seeker, News Explorer, Consistency King (7-day streak), Audio Master (10 Eyes-Free sessions), and Typing Legend (Lv 50).
- **Daily Challenges & Global Leaderboards**: Daily quest tracking plus Weekly and All-Time leaderboards.

### 3. Eyes-Free Audio Typing Mode ("Listen. Remember. Type.")
- Uses the browser's **Web Speech API (`SpeechSynthesis`)** to speak words, sentences, or paragraphs aloud.
- **Strictly Hidden Target Text**: Original text stays completely hidden from the screen while active and is only revealed when the challenge ends, alongside a character-level comparison diff.
- **Full Audio Controls**: Start Audio, Pause/Resume, Replay (`Ctrl+Space`), system voice selector, speech speed (`0.6x`–`1.5x`), difficulty selector (`word`, `sentence`, `paragraph`), and toggleable Web Audio keystroke chimes.

### 4. Typing Modes
- **Quick Typing Test**: 15s, 30s, 60s, and 120s timed sprints.
- **Sentence Challenge**: Timed single-sentence completion.
- **Paragraph Challenge**: Full knowledge passage practice.
- **Custom Practice**: Paste your own study notes or text.
- **Daily Challenge**: Daily curated/news passage with bonus XP.
- Standard 5-character-per-word WPM calculation, real-time character highlighting, backspace handling, pause/resume, and detailed post-test breakdown.

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide React
- **Backend**: Node.js, Express.js, Zod, JWT (`jsonwebtoken`), `bcryptjs`, `node-cron`
- **Database**: SQLite with Prisma ORM
- **Browser APIs**: Web Speech API (`SpeechSynthesis`) & Web Audio API

---

## Project Structure

```
typequest/
├── .env.example
├── package.json
├── client/                  # React + TypeScript + Vite frontend
│   ├── src/
│   │   ├── components/      # Navbar, AuthModal, AchievementBadge, ResultSummaryModal
│   │   ├── context/         # AuthContext (guest & registered session + theme)
│   │   ├── lib/             # API client & Web Audio synthesizer
│   │   ├── pages/           # 8 full application pages
│   │   └── types/           # Shared TypeScript interfaces
└── server/                  # Express + Prisma + SQLite backend
    ├── prisma/              # schema.prisma, migrations, seed.js & seedData.js
    └── src/
        ├── config/          # env.js, prisma.js, gamification.js
        ├── middleware/      # JWT auth & Zod error handler
        ├── routes/          # auth, profile, knowledge, typing, gamification
        └── services/        # newsService.js, gamificationService.js
```

---

## Installation & Running Locally

### 1. Install Dependencies
```bash
cd typequest
npm run install:all
```

### 2. Configure Environment Variables
Copy `.env.example` to `server/.env`:
```bash
cp .env.example server/.env
```
By default, `NEWS_PROVIDER=curated` works out of the box with zero API keys required.

### 3. Set Up Database & Seed Sample Data
```bash
npm run db:migrate
npm run db:seed
```

### 4. Run in Development Mode
Runs both the Express backend (`http://localhost:5000`) and Vite frontend (`http://localhost:5173`):
```bash
npm run dev
```

### 5. Production Build & Start
```bash
npm run build
npm start
```

---

## Configuring a Live News API (Optional)

In `server/.env`:

**Option A — NewsAPI.org**
```env
NEWS_PROVIDER=newsapi
NEWS_API_KEY=your_newsapi_key_here
NEWS_COUNTRY=in
NEWS_REFRESH_INTERVAL_MINUTES=10
```

**Option B — GNews.io**
```env
NEWS_PROVIDER=gnews
NEWS_API_KEY=your_gnews_api_key_here
NEWS_COUNTRY=in
NEWS_REFRESH_INTERVAL_MINUTES=10
```

Restart the backend server or click **Refresh News Feed** in the Knowledge Hub. If the key is missing or rate-limited, TypeQuest safely falls back to cached news or curated passages.

---

## Demo Account & Guest Mode

- **Guest Access**: Opens automatically on first visit and persists all progress in SQLite. You can upgrade a guest session to a full account at any time via **Save Progress**.
- **Seeded Demo Account**:
  - Username: `arjun_dev`
  - Password: `TypeQuest123!`

---

## Implemented Features & Notes

- **Implemented**: All 8 pages (Landing, Dashboard, Typing Test, Eyes-Free Mode, Achievements, Leaderboard, Knowledge Hub, Profile & Settings), dark/light mode, real-time typing engine across 5 modes + Eyes-Free audio mode, configurable XP/level/medal/streak/daily-challenge gamification, SQLite persistence, and pluggable News API + curated fallback.
- **Browser Note**: Eyes-Free Mode relies on the browser's built-in `window.speechSynthesis` engine. Voice availability depends on the user's operating system and browser (Chrome, Edge, and Safari offer the widest voice sets).
