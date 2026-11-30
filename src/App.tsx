import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  Home,
  Library,
  ShieldCheck,
  Sparkles,
  User,
  WalletCards,
} from 'lucide-react';
import {
  LearningLevel,
  ModuleId,
  QuizAttempt,
  normalizeLearningLevel,
} from './data/fincapData';
import { AiHealthStatus, fetchAiHealth } from './utils/aiClient';
import { SafetyBanner, ThemeToggle } from './components/NothingPrimitives';
import { OnboardingDialog, UserProfile } from './components/OnboardingDialog';
import { LandingView } from './components/LandingView';
import { LearnHubView } from './components/LearnHubView';
import { SavedBudget, ToolTab, ToolsView } from './components/ToolsView';
import { ScamCheckView } from './components/ScamCheckView';
import { AiTutorView, TutorChatSession, TutorMessage } from './components/AiTutorView';
import { QuizDialog } from './components/QuizDialog';
import { DashboardView } from './components/DashboardView';
import { GlossarySafetyView } from './components/GlossarySafetyView';
import { ConnectedAppsView } from './components/ConnectedAppsView';

type PageId =
  | 'home'
  | 'learn'
  | 'tools'
  | 'scam'
  | 'tutor'
  | 'connected'
  | 'dashboard'
  | 'glossary';

const STORAGE_KEY = 'fincap_state_v2';

interface PersistedState {
  profile: UserProfile;
  completedLessons: Record<string, boolean>;
  quizScores: Record<string, number>;
  quizLevels: Partial<Record<ModuleId, LearningLevel>>;
  quizHistory: QuizAttempt[];
  toolsUsed: Partial<Record<ToolTab, boolean>>;
  savedBudgets: SavedBudget[];
  chats: TutorMessage[];
  chatSessions: TutorChatSession[];
}

const DEFAULT_STATE: PersistedState = {
  profile: {
    name: '',
    level: 'Level 1 · Starter',
    goal: 'Everything',
    language: 'English',
    onboarded: false,
  },
  completedLessons: {},
  quizScores: {},
  quizLevels: {},
  quizHistory: [],
  toolsUsed: {},
  savedBudgets: [],
  chats: [],
  chatSessions: [],
};

const NAV_ITEMS: Array<{
  id: PageId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', shortLabel: 'Home', icon: Home },
  { id: 'learn', label: 'Learn Hub', shortLabel: 'Learn', icon: BookOpen },
  { id: 'tools', label: 'Calculators', shortLabel: 'Tools', icon: Calculator },
  { id: 'scam', label: 'Scam Check', shortLabel: 'Scam', icon: ShieldCheck },
  { id: 'tutor', label: 'AI Tutor', shortLabel: 'Tutor', icon: Sparkles },
  { id: 'connected', label: 'Connected Apps', shortLabel: 'Apps', icon: WalletCards },
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Progress', icon: Award },
  { id: 'glossary', label: 'Glossary & Safety', shortLabel: 'Glossary', icon: Library },
];

export function App() {
  const [state, setState] = useState<PersistedState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_STATE,
          ...parsed,
          profile: {
            ...DEFAULT_STATE.profile,
            ...parsed.profile,
            level: normalizeLearningLevel(parsed?.profile?.level),
          },
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_STATE;
  });

  const [aiHealth, setAiHealth] = useState<AiHealthStatus>({
    ok: false,
    aiConfigured: false,
    model: 'gemini-2.5-flash',
  });

  const [page, setPage] = useState<PageId>('home');
  const [selectedModule, setSelectedModule] = useState<ModuleId>('interest');
  const [activeTool, setActiveTool] = useState<ToolTab>('interest');
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [quizModuleId, setQuizModuleId] = useState<ModuleId | null>(null);

  useEffect(() => {
    fetchAiHealth().then(setAiHealth);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage write errors
    }
  }, [state]);

  const navigate = (next: PageId) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenModule = (modId?: ModuleId) => {
    if (modId) setSelectedModule(modId);
    navigate('learn');
  };

  const handleTryToolForModule = (modId: ModuleId) => {
    if (modId === 'interest' || modId === 'investing') {
      setActiveTool('interest');
      navigate('tools');
    } else if (modId === 'credit') {
      setActiveTool('emi');
      navigate('tools');
    } else if (modId === 'budgeting') {
      setActiveTool('budget');
      navigate('tools');
    } else {
      navigate('scam');
    }
  };

  const handleAskTutorAboutLesson = (lessonTitle: string, modId: ModuleId) => {
    setSelectedModule(modId);
    navigate('tutor');
    if (state.chats.length === 0) {
      setState((prev) => ({
        ...prev,
        chats: [
          {
            id: `sys-${Date.now()}`,
            role: 'assistant',
            text: `Topic context set to "${lessonTitle}". Ask your question below.`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ],
      }));
    }
  };

  const handleCompleteLesson = (lessonId: string) => {
    setState((prev) => ({
      ...prev,
      completedLessons: { ...prev.completedLessons, [lessonId]: true },
    }));
  };

  const handleCompleteQuiz = (
    moduleId: ModuleId,
    scorePercent: number,
    levelUsed: LearningLevel,
    meta?: { correctCount: number; totalQuestions: number; isAiGenerated: boolean },
  ) => {
    const attempt: QuizAttempt = {
      id: `qa-${Date.now()}`,
      moduleId,
      scorePercent,
      correctCount: meta?.correctCount,
      totalQuestions: meta?.totalQuestions,
      isAiGenerated: meta?.isAiGenerated,
      level: levelUsed,
      passed: scorePercent >= 70,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setState((prev) => ({
      ...prev,
      quizScores: {
        ...prev.quizScores,
        [moduleId]: Math.max(prev.quizScores[moduleId] ?? 0, scorePercent),
      },
      quizLevels: {
        ...prev.quizLevels,
        [moduleId]: levelUsed,
      },
      quizHistory: [attempt, ...(prev.quizHistory ?? [])].slice(0, 20),
    }));
  };

  const handleToolUsed = (tool: ToolTab) => {
    setState((prev) => {
      if (prev.toolsUsed?.[tool]) return prev;
      return {
        ...prev,
        toolsUsed: { ...prev.toolsUsed, [tool]: true },
      };
    });
  };

  const handleSaveBudget = (budget: SavedBudget) => {
    setState((prev) => ({
      ...prev,
      savedBudgets: [budget, ...prev.savedBudgets].slice(0, 6),
    }));
  };

  const handleAddChats = (newMsgs: TutorMessage[]) => {
    setState((prev) => ({
      ...prev,
      chats: [...prev.chats, ...newMsgs].slice(-30),
    }));
  };

  const handleNewChat = () => {
    setState((prev) => {
      if (prev.chats.length === 0) return prev;
      const firstUserMsg = prev.chats.find((m) => m.role === 'user');
      const title = firstUserMsg
        ? firstUserMsg.text.slice(0, 48)
        : prev.chats[0].text.slice(0, 48);
      const archived: TutorChatSession = {
        id: `chat-${Date.now()}`,
        title,
        messages: prev.chats,
        updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      return {
        ...prev,
        chats: [],
        chatSessions: [archived, ...(prev.chatSessions ?? [])].slice(0, 15),
      };
    });
  };

  const handleClearChat = () => {
    setState((prev) => ({
      ...prev,
      chats: [],
    }));
  };

  const handleLoadChatSession = (sessionId: string) => {
    setState((prev) => {
      const target = (prev.chatSessions ?? []).find((s) => s.id === sessionId);
      if (!target) return prev;
      return {
        ...prev,
        chats: target.messages,
      };
    });
  };

  const handleDeleteChatSession = (sessionId: string) => {
    setState((prev) => ({
      ...prev,
      chatSessions: (prev.chatSessions ?? []).filter((s) => s.id !== sessionId),
    }));
  };

  const handleUpdateProfile = (patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  };

  const handleResetAllData = () => {
    setState(DEFAULT_STATE);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-dvh flex flex-col pb-24 md:pb-10">
      <SafetyBanner onOpenSafety={() => navigate('glossary')} />

      <header className="sticky top-0 z-30 border-b border-dotted border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-background)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2 text-left cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0a0a0b]">
              <img
                src="/fincap-logo.jpg"
                alt="FinCap App Icon"
                className="h-full w-full scale-115 object-cover"
              />
            </span>
            <div className="flex items-baseline">
              <span className="font-dot text-xl font-bold tracking-tight">FINCAP</span>
              <span className="ml-1.5 hidden font-mono-tech text-[10px] uppercase tracking-widest text-[var(--nothing-red)] xl:inline">
                // LITERACY
              </span>
            </div>
          </button>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--md-sys-color-on-surface)] text-[var(--md-sys-color-surface)] underline decoration-[var(--nothing-red)] decoration-2 underline-offset-4'
                      : 'text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container)] hover:text-[var(--md-sys-color-on-surface)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setOnboardingOpen(true)}
              className="m3-btn m3-btn-tonal !min-h-[40px] !px-3 !py-1.5 text-xs"
            >
              <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[150px]">
                {state.profile.name
                  ? `${state.profile.name} · ${state.profile.level.split(' · ')[0]}`
                  : state.profile.level}
              </span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {page === 'home' && (
          <LandingView
            profile={state.profile}
            aiHealth={aiHealth}
            completedLessons={state.completedLessons}
            quizScores={state.quizScores}
            onStartLearning={handleOpenModule}
            onOpenScamCheck={() => navigate('scam')}
            onOpenOnboarding={() => setOnboardingOpen(true)}
            onOpenTools={() => navigate('tools')}
            onOpenTutor={() => navigate('tutor')}
          />
        )}

        {page === 'learn' && (
          <LearnHubView
            selectedModuleId={selectedModule}
            onSelectModule={setSelectedModule}
            completedLessons={state.completedLessons}
            onCompleteLesson={handleCompleteLesson}
            quizScores={state.quizScores}
            onStartQuiz={(modId) => setQuizModuleId(modId)}
            onTryToolForModule={handleTryToolForModule}
            onAskTutorAboutLesson={handleAskTutorAboutLesson}
          />
        )}

        {page === 'tools' && (
          <ToolsView
            activeTool={activeTool}
            onChangeTool={(tool) => {
              setActiveTool(tool);
              handleToolUsed(tool);
            }}
            onSaveBudget={(budget) => {
              handleSaveBudget(budget);
              handleToolUsed('budget');
            }}
            onToolUsed={handleToolUsed}
          />
        )}

        {page === 'scam' && <ScamCheckView />}

        {page === 'tutor' && (
          <AiTutorView
            level={state.profile.level}
            activeModule={selectedModule}
            aiHealth={aiHealth}
            messages={state.chats}
            sessions={state.chatSessions}
            onAddMessages={handleAddChats}
            onNewChat={handleNewChat}
            onClearChat={handleClearChat}
            onLoadSession={handleLoadChatSession}
            onDeleteSession={handleDeleteChatSession}
            onLaunchQuiz={(modId) => setQuizModuleId(modId)}
          />
        )}

        {page === 'connected' && <ConnectedAppsView aiConfigured={aiHealth.aiConfigured} />}

        {page === 'dashboard' && (
          <DashboardView
            profile={state.profile}
            completedLessons={state.completedLessons}
            quizScores={state.quizScores}
            quizLevels={state.quizLevels}
            quizHistory={state.quizHistory}
            toolsUsed={state.toolsUsed}
            savedBudgets={state.savedBudgets}
            chats={state.chats}
            onOpenOnboarding={() => setOnboardingOpen(true)}
            onChangeLevel={(lvl) => handleUpdateProfile({ level: lvl })}
            onOpenModule={handleOpenModule}
          />
        )}

        {page === 'glossary' && <GlossarySafetyView onResetAllData={handleResetAllData} />}
      </main>

      {page !== 'tutor' && (
        <button
          type="button"
          onClick={() => navigate('tutor')}
          aria-label="Open AI Tutor"
          className="fixed bottom-20 right-4 z-30 md:bottom-6 md:right-6 m3-btn m3-btn-red shadow-lg !px-4 !py-3"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span className="font-mono-tech text-xs font-bold uppercase tracking-wider">
            Ask Gemini
          </span>
        </button>
      )}

      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-7 border-t border-dotted border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)]/95 backdrop-blur-md px-1 py-1.5 lg:hidden"
      >
        {NAV_ITEMS.filter((i) => i.id !== 'tutor').map((item) => {
          const Icon = item.icon;
          const active = page === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold cursor-pointer"
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  active
                    ? 'bg-[var(--nothing-red-container)] text-[var(--on-nothing-red-container)]'
                    : 'text-[var(--md-sys-color-on-surface-variant)]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span
                className={
                  active
                    ? 'font-bold text-[var(--md-sys-color-on-surface)] underline decoration-[var(--nothing-red)]'
                    : 'text-[var(--md-sys-color-on-surface-variant)]'
                }
              >
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>

      <OnboardingDialog
        open={onboardingOpen}
        onClose={() => setOnboardingOpen(false)}
        profile={state.profile}
        onSave={handleUpdateProfile}
      />

      <QuizDialog
        open={quizModuleId !== null}
        moduleId={quizModuleId}
        aiConfigured={aiHealth.aiConfigured}
        level={state.profile.level}
        onClose={() => setQuizModuleId(null)}
        onCompleteQuiz={handleCompleteQuiz}
      />
    </div>
  );
}

export default App;
