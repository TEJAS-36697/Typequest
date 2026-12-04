import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { TypingTestPage } from './pages/TypingTestPage';
import { EyesFreePage } from './pages/EyesFreePage';
import { AchievementsPage } from './pages/AchievementsPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { KnowledgeHubPage } from './pages/KnowledgeHubPage';
import { SettingsPage } from './pages/SettingsPage';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'TypeQuest — Type. Learn. Level Up.',
  '/dashboard': 'Dashboard | TypeQuest',
  '/practice': 'Typing Practice | TypeQuest',
  '/eyes-free': 'Eyes-Free Audio Mode | TypeQuest',
  '/knowledge': 'Knowledge Hub | TypeQuest',
  '/achievements': 'Medals & Achievements | TypeQuest',
  '/leaderboard': 'Leaderboard | TypeQuest',
  '/settings': 'Profile & Settings | TypeQuest',
};

function AppShell() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    document.title = ROUTE_TITLES[location.pathname] || 'TypeQuest — Type. Learn. Level Up.';
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main-content" className="skip-link visually-hidden px-4 py-2 bg-cyan-600 text-white font-bold rounded-br-xl z-50 top-0 left-0">
        Skip to main content
      </a>
      <Navbar onOpenAuth={() => setAuthModalOpen(true)} />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/practice" element={<TypingTestPage />} />
          <Route path="/eyes-free" element={<EyesFreePage />} />
          <Route path="/knowledge" element={<KnowledgeHubPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/settings" element={<SettingsPage onOpenAuth={() => setAuthModalOpen(true)} />} />
        </Routes>
      </main>
      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}
