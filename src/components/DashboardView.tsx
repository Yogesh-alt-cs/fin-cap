import React from 'react';
import { Award, BookCheck, CheckCircle2, Gauge, MessageSquare, PiggyBank, User } from 'lucide-react';
import {
  LEARNING_LEVELS,
  LearningLevel,
  MODULES,
  ModuleId,
  QuizAttempt,
} from '../data/fincapData';
import { formatINR } from '../utils/calculators';
import { DotProgressRing, SegmentedConfidenceMeter } from './NothingPrimitives';
import { UserProfile } from './OnboardingDialog';
import { SavedBudget, ToolTab } from './ToolsView';
import { TutorMessage } from './AiTutorView';

export const DashboardView: React.FC<{
  profile: UserProfile;
  completedLessons: Record<string, boolean>;
  quizScores: Record<string, number>;
  quizLevels?: Partial<Record<ModuleId, LearningLevel>>;
  quizHistory?: QuizAttempt[];
  toolsUsed?: Partial<Record<ToolTab, boolean>>;
  savedBudgets: SavedBudget[];
  chats: TutorMessage[];
  onOpenOnboarding: () => void;
  onChangeLevel?: (level: LearningLevel) => void;
  onOpenModule: (id: ModuleId) => void;
}> = ({
  profile,
  completedLessons,
  quizScores,
  quizLevels = {},
  quizHistory = [],
  toolsUsed = {},
  savedBudgets,
  chats,
  onOpenOnboarding,
  onChangeLevel,
  onOpenModule,
}) => {
  const totalLessons = MODULES.reduce((acc, m) => acc + m.lessons.length, 0);
  const completedCount = Object.values(completedLessons).filter(Boolean).length;
  const lessonScore = (completedCount / Math.max(1, totalLessons)) * 50;

  const badgeCount = MODULES.filter((m) => (quizScores[m.id] ?? 0) >= 70).length;
  const quizScoreContribution = (badgeCount / MODULES.length) * 40;
  const budgetContribution = savedBudgets.length > 0 ? 10 : 0;
  const confidenceScore = Math.min(
    100,
    Math.round(lessonScore + quizScoreContribution + budgetContribution),
  );

  const toolsCount = Object.values(toolsUsed).filter(Boolean).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[var(--md-sys-color-on-surface-variant)]">
            PROGRESS &amp; BADGES
          </p>
          <h1 className="font-dot text-2xl font-bold sm:text-3xl">
            {profile.name ? `${profile.name.toUpperCase()} // DASHBOARD` : 'YOUR LEARNING DASHBOARD'}
          </h1>
        </div>

        <button type="button" onClick={onOpenOnboarding} className="m3-btn m3-btn-tonal text-xs">
          <User className="h-4 w-4" aria-hidden="true" />
          {profile.level} · {profile.goal}
        </button>
      </div>

      {/* Money Confidence Meter + Saved Status Strip */}
      <section className="m3-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-dot text-xl font-bold">MONEY CONFIDENCE METER</h2>
            <p className="text-sm text-[var(--md-sys-color-on-surface-variant)]">
              All progress, difficulty level, quiz scores, and budgets are saved automatically.
            </p>
          </div>
          <div className="font-mono-tech text-xs rounded-full border border-[var(--md-sys-color-outline-variant)] px-3 py-1">
            {completedCount}/{totalLessons} LESSONS · {badgeCount}/{MODULES.length} BADGES
          </div>
        </div>
        <SegmentedConfidenceMeter score={confidenceScore} />

        {/* Saved Activity Status Summary */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="m3-tonal-card p-3">
            <div className="font-mono-tech text-[10px] uppercase text-[var(--md-sys-color-on-surface-variant)]">
              LESSONS DONE
            </div>
            <div className="font-dot text-xl font-bold mt-0.5">
              {completedCount} / {totalLessons}
            </div>
          </div>
          <div className="m3-tonal-card p-3">
            <div className="font-mono-tech text-[10px] uppercase text-[var(--md-sys-color-on-surface-variant)]">
              QUIZZES LOGGED
            </div>
            <div className="font-dot text-xl font-bold mt-0.5">{quizHistory.length}</div>
          </div>
          <div className="m3-tonal-card p-3">
            <div className="font-mono-tech text-[10px] uppercase text-[var(--md-sys-color-on-surface-variant)]">
              TOOLS EXPLORED
            </div>
            <div className="font-dot text-xl font-bold mt-0.5">{toolsCount} / 3</div>
          </div>
          <div className="m3-tonal-card p-3">
            <div className="font-mono-tech text-[10px] uppercase text-[var(--md-sys-color-on-surface-variant)]">
              BUDGETS &amp; CHATS
            </div>
            <div className="font-dot text-xl font-bold mt-0.5">
              {savedBudgets.length} · {chats.filter((c) => c.role === 'user').length}
            </div>
          </div>
        </div>
      </section>

      {/* 5-Level Difficulty Selector (Saved to Profile & LocalStorage) */}
      <section className="m3-card p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-[var(--nothing-red)]" aria-hidden="true" />
            <h2 className="font-dot text-lg font-bold">DIFFICULTY LEVEL (5 LEVELS)</h2>
          </div>
          <span className="font-mono-tech text-xs text-[var(--md-sys-color-on-surface-variant)]">
            SAVED: {profile.level}
          </span>
        </div>

        <div className="grid gap-2 sm:grid-cols-5">
          {LEARNING_LEVELS.map((lvl) => {
            const active = profile.level === lvl.id;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => onChangeLevel?.(lvl.id)}
                aria-pressed={active}
                className={`rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--nothing-red)] bg-[var(--nothing-red-container)] text-[var(--on-nothing-red-container)]'
                    : 'border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] hover:bg-[var(--md-sys-color-surface-container)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 font-mono-tech text-xs font-bold">
                  <span>{lvl.short}</span>
                  {active && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                </div>
                <p className="mt-1 text-[11px] leading-snug opacity-80">{lvl.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Module Badges */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {MODULES.map((m) => {
          const done = m.lessons.filter((l) => completedLessons[l.id]).length;
          const pct = Math.round((done / m.lessons.length) * 100);
          const qScore = quizScores[m.id];
          const qLevel = quizLevels[m.id];
          const unlocked = (qScore ?? 0) >= 70;

          return (
            <div key={m.id} className="m3-card p-5 flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[11px] font-bold text-[var(--md-sys-color-on-surface-variant)]">
                  {m.badgeCode}
                </span>
                <DotProgressRing percent={pct} size={48} accent={m.accentToken} />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <Award
                    className={`h-5 w-5 ${
                      unlocked
                        ? 'text-[var(--nothing-red)]'
                        : 'text-[var(--md-sys-color-outline)]'
                    }`}
                    aria-hidden="true"
                  />
                  <h3 className="font-bold">{m.badgeName}</h3>
                </div>
                <p className="mt-1 text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  {typeof qScore === 'number'
                    ? `${unlocked ? 'Unlocked' : 'Best'}: ${qScore}%${qLevel ? ` (${qLevel.split(' · ')[0]})` : ''}`
                    : 'Score 70%+ on module quiz to unlock'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onOpenModule(m.id)}
                className="m3-btn m3-btn-tonal !min-h-[38px] text-xs w-full"
              >
                <BookCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Open {m.title}
              </button>
            </div>
          );
        })}
      </section>

      {/* Recent Quiz History */}
      <section className="m3-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[var(--nothing-red)]" aria-hidden="true" />
            <h2 className="font-dot text-lg font-bold">QUIZ HISTORY &amp; LEVEL LOG</h2>
          </div>
          <span className="font-mono-tech text-xs text-[var(--md-sys-color-on-surface-variant)]">
            {quizHistory.length} ATTEMPTS SAVED
          </span>
        </div>

        {quizHistory.length === 0 ? (
          <p className="text-sm text-[var(--md-sys-color-on-surface-variant)]">
            Complete a module quiz in the Learn Hub to save your score and difficulty level here.
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {quizHistory.slice(0, 6).map((item) => {
              const mod = MODULES.find((m) => m.id === item.moduleId);
              return (
                <div
                  key={item.id}
                  className="m3-tonal-card p-3.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-bold">{mod?.title ?? item.moduleId}</div>
                    <div className="font-mono-tech text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                      {item.level}
                      {typeof item.correctCount === 'number' && typeof item.totalQuestions === 'number'
                        ? ` · ${item.correctCount}/${item.totalQuestions} Qs`
                        : ''}
                      {item.isAiGenerated ? ' · AI GEMINI' : ''}
                      {` · ${item.timestamp}`}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 font-mono-tech text-xs font-bold ${
                      item.passed
                        ? 'bg-[var(--safe-container)] text-[var(--on-safe-container)]'
                        : 'bg-[var(--warn-container)] text-[var(--on-warn-container)]'
                    }`}
                  >
                    {item.scorePercent}%
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="m3-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <PiggyBank className="h-5 w-5 text-[var(--safe-color)]" aria-hidden="true" />
            <h2 className="font-dot text-lg font-bold">SAVED BUDGETS</h2>
          </div>

          {savedBudgets.length === 0 ? (
            <p className="text-sm text-[var(--md-sys-color-on-surface-variant)]">
              No saved budgets yet. Create one in the 50/30/20 Budget Planner.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {savedBudgets.map((b) => (
                <li key={b.id} className="m3-tonal-card p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold">{b.label}</div>
                    <div className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                      Income: {formatINR(b.income)} · Savings:{' '}
                      {formatINR(b.categories.savings || 0)}
                    </div>
                  </div>
                  <span className="font-mono-tech text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                    {b.savedAt}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="m3-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-[var(--nothing-red)]" aria-hidden="true" />
            <h2 className="font-dot text-lg font-bold">RECENT TUTOR CHATS</h2>
          </div>

          {chats.length === 0 ? (
            <p className="text-sm text-[var(--md-sys-color-on-surface-variant)]">
              Your Gemini Tutor questions will appear here for quick review.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {chats
                .filter((c) => c.role === 'user')
                .slice(-4)
                .reverse()
                .map((c) => (
                  <li key={c.id} className="m3-tonal-card p-3.5 flex items-center justify-between gap-2">
                    <span className="text-sm font-medium truncate">&ldquo;{c.text}&rdquo;</span>
                    <span className="font-mono-tech text-[11px] shrink-0 text-[var(--md-sys-color-on-surface-variant)]">
                      {c.timestamp}
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
