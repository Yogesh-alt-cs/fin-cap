import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CreditCard,
  Landmark,
  Percent,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { MODULES, ModuleId } from '../data/fincapData';
import { AiHealthStatus } from '../utils/aiClient';
import { DotProgressRing } from './NothingPrimitives';
import { UserProfile } from './OnboardingDialog';

const MODULE_ICONS: Record<ModuleId, React.ReactNode> = {
  interest: <Percent className="h-5 w-5" aria-hidden="true" />,
  budgeting: <PiggyBank className="h-5 w-5" aria-hidden="true" />,
  credit: <CreditCard className="h-5 w-5" aria-hidden="true" />,
  safety: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
  banking: <Landmark className="h-5 w-5" aria-hidden="true" />,
  investing: <TrendingUp className="h-5 w-5" aria-hidden="true" />,
};

export const LandingView: React.FC<{
  profile: UserProfile;
  aiHealth: AiHealthStatus;
  completedLessons: Record<string, boolean>;
  quizScores: Record<string, number>;
  onStartLearning: (moduleId?: ModuleId) => void;
  onOpenScamCheck: () => void;
  onOpenOnboarding: () => void;
  onOpenTools: () => void;
  onOpenTutor: () => void;
}> = ({
  profile,
  aiHealth,
  completedLessons,
  quizScores,
  onStartLearning,
  onOpenScamCheck,
  onOpenOnboarding,
  onOpenTools,
  onOpenTutor,
}) => {
  return (
    <div className="space-y-8">
      <section className="m3-card relative overflow-hidden p-6 sm:p-10">
        <div className="grid gap-8 lg:grid-cols-[1.35fr_0.95fr] lg:items-center">
          <div className="space-y-5">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="font-mono-tech inline-flex items-center gap-2 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] px-3 py-1 text-[11px] font-bold uppercase tracking-widest">
                <span
                  className={`h-2 w-2 rounded-full ${
                    aiHealth.aiConfigured ? 'bg-[var(--safe-color)]' : 'bg-[var(--nothing-red)]'
                  }`}
                  aria-hidden="true"
                />
                {aiHealth.aiConfigured ? `GEMINI LIVE // ${aiHealth.model}` : 'FINCAP // V1.0'}
              </span>
              <span className="font-mono-tech rounded-full border border-dotted border-[var(--md-sys-color-outline)] px-3 py-1 text-[11px] uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
                Explain, don&apos;t advise
              </span>
            </div>

            <h1 className="font-dot text-3xl leading-[1.15] tracking-tight sm:text-5xl">
              MONEY MADE CLEAR.
              <br />
              <span className="text-[var(--nothing-red)]">SIMPLE. VISUAL. SAFE.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--md-sys-color-on-surface-variant)] sm:text-lg">
              Learn interest, budgeting, credit, and UPI scam protection in plain language. Enter
              your own numbers in calculators, check real messages with Gemini AI, and track your
              progress.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onStartLearning()}
                className="m3-btn m3-btn-primary"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Start learning
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button type="button" onClick={onOpenScamCheck} className="m3-btn m3-btn-red">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Check a message
              </button>

              <button type="button" onClick={onOpenOnboarding} className="m3-btn m3-btn-tonal">
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                {profile.onboarded ? `${profile.name} · ${profile.level}` : 'Personalise setup'}
              </button>
            </div>
          </div>

          <div className="m3-tonal-card space-y-4 p-5">
            <div className="flex items-center justify-between border-b border-dotted border-[var(--md-sys-color-outline-variant)] pb-3">
              <span className="font-mono-tech text-xs font-bold uppercase tracking-widest text-[var(--md-sys-color-on-surface-variant)]">
                INTERACTIVE WORKSPACE
              </span>
              <span
                className={`font-mono-tech text-[11px] font-bold ${
                  aiHealth.aiConfigured ? 'text-[var(--safe-color)]' : 'text-[var(--warn-color)]'
                }`}
              >
                {aiHealth.aiConfigured ? 'AI READY' : 'KEY NEEDED'}
              </span>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={onOpenTools}
                className="m3-card m3-card-interactive flex w-full items-center justify-between p-4 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--md-sys-color-surface-container)]">
                    <Calculator className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">Interest, EMI &amp; 50/30/20 Tools</div>
                    <div className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                      Calculate with your own numbers + AI explanation
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenTutor}
                className="m3-card m3-card-interactive flex w-full items-center justify-between p-4 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--nothing-red-container)] text-[var(--on-nothing-red-container)]">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">Ask Gemini AI Tutor</div>
                    <div className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                      Structured plain-language answers &amp; guardrails
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[var(--md-sys-color-on-surface-variant)]">
              <span>{profile.onboarded ? `Goal: ${profile.goal}` : 'Setup takes 30 seconds'}</span>
              <span className="font-mono-tech">Helpline 1930 · Never share OTP/PIN</span>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="topics-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[var(--md-sys-color-on-surface-variant)]">
              CORE CURRICULUM // 4 MODULES
            </p>
            <h2 id="topics-heading" className="font-dot text-2xl font-bold">
              PICK A TOPIC TO START
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onStartLearning()}
            className="font-mono-tech text-xs font-bold uppercase tracking-wider underline decoration-dotted underline-offset-4 hover:text-[var(--nothing-red)] cursor-pointer"
          >
            Open Learn Hub →
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((mod) => {
            const doneCount = mod.lessons.filter((l) => completedLessons[l.id]).length;
            const percent = Math.round((doneCount / mod.lessons.length) * 100);
            const hasQuiz = typeof quizScores[mod.id] === 'number';

            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onStartLearning(mod.id)}
                className="m3-card m3-card-interactive flex flex-col justify-between p-5 text-left cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[11px] font-bold tracking-widest text-[var(--md-sys-color-on-surface-variant)]">
                      {mod.code}
                    </span>
                    <DotProgressRing percent={percent} size={50} accent={mod.accentToken} />
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-sys-color-surface-container)]"
                      style={{ color: mod.accentToken }}
                    >
                      {MODULE_ICONS[mod.id]}
                    </span>
                    <h3 className="text-lg font-extrabold tracking-tight">{mod.title}</h3>
                  </div>

                  <p className="text-sm leading-snug text-[var(--md-sys-color-on-surface-variant)]">
                    {mod.subtitle}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-dotted border-[var(--md-sys-color-outline-variant)] pt-3 font-mono-tech text-[11px]">
                  <span>
                    {doneCount}/{mod.lessons.length} LESSONS
                  </span>
                  <span className={hasQuiz ? 'font-bold text-[var(--safe-color)]' : ''}>
                    {hasQuiz ? `QUIZ ${quizScores[mod.id]}%` : 'START →'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
