import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { LEARNING_LEVELS, LearningLevel, MODULES, ModuleId, QuizQuestion } from '../data/fincapData';
import { requestGeneratedQuiz } from '../utils/aiClient';
import { AccessibleDialog } from './NothingPrimitives';

export const QuizDialog: React.FC<{
  open: boolean;
  moduleId: ModuleId | null;
  aiConfigured?: boolean;
  level?: LearningLevel;
  onClose: () => void;
  onCompleteQuiz: (
    moduleId: ModuleId,
    scorePercent: number,
    levelUsed: LearningLevel,
    meta?: { correctCount: number; totalQuestions: number; isAiGenerated: boolean },
  ) => void;
}> = ({
  open,
  moduleId,
  aiConfigured = true,
  level = 'Level 1 · Starter',
  onClose,
  onCompleteQuiz,
}) => {
  const mod = MODULES.find((m) => m.id === moduleId) ?? MODULES[0];

  const [quizLevel, setQuizLevel] = useState<LearningLevel>(level);
  const [questions, setQuestions] = useState<QuizQuestion[]>(mod.quiz);
  const [isAiGenerated, setIsAiGenerated] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const [step, setStep] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const resetProgress = useCallback(() => {
    setStep(0);
    setChosen(null);
    setCorrectCount(0);
    setFinished(false);
  }, []);

  const generateAiQuiz = useCallback(
    async (targetLevel: LearningLevel = quizLevel) => {
      setGenerating(true);
      setGenError(null);
      resetProgress();
      try {
        const res = await requestGeneratedQuiz({
          moduleId: mod.id,
          moduleTitle: mod.title,
          moduleSubtitle: mod.subtitle,
          lessonTitles: mod.lessons.map((l) => l.title),
          level: targetLevel,
          count: 10,
        });
        if (res.questions && res.questions.length > 0) {
          setQuestions(res.questions);
          setIsAiGenerated(true);
        } else {
          setQuestions(mod.quiz);
          setIsAiGenerated(false);
        }
      } catch (err) {
        setQuestions(mod.quiz);
        setIsAiGenerated(false);
        setGenError(
          err instanceof Error
            ? `${err.message} Showing curated questions instead.`
            : 'Could not generate AI quiz. Showing curated questions instead.',
        );
      } finally {
        setGenerating(false);
      }
    },
    [mod, quizLevel, resetProgress],
  );

  useEffect(() => {
    if (!open || !moduleId) return;
    setQuizLevel(level);
    resetProgress();
    if (aiConfigured) {
      void generateAiQuiz(level);
    } else {
      setQuestions(mod.quiz);
      setIsAiGenerated(false);
      setGenError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, moduleId, aiConfigured, level]);

  const current = questions[step] ?? questions[0];

  const handleClose = () => {
    resetProgress();
    onClose();
  };

  const handlePick = (idx: number) => {
    if (chosen !== null || !current) return;
    setChosen(idx);
    if (idx === current.correctIndex) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNext = () => {
    if (step < questions.length - 1) {
      setStep((s) => s + 1);
      setChosen(null);
    } else {
      const pct = Math.round((correctCount / questions.length) * 100);
      setFinished(true);
      onCompleteQuiz(mod.id, pct, quizLevel, {
        correctCount,
        totalQuestions: questions.length,
        isAiGenerated,
      });
    }
  };

  const finalPct = Math.round((correctCount / questions.length) * 100);
  const earnedBadge = finalPct >= 70;

  return (
    <AccessibleDialog
      open={open}
      onClose={handleClose}
      title={`${mod.title.toUpperCase()} // QUIZ`}
      titleId="quiz-dialog-title"
    >
      {generating ? (
        <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--nothing-red)]" aria-hidden="true" />
          <div className="font-mono-tech text-xs uppercase tracking-widest text-[var(--md-sys-color-on-surface-variant)]">
            GEMINI VIA OPENROUTER // GENERATING
          </div>
          <p className="text-sm text-[var(--md-sys-color-on-surface-variant)]">
            Creating a fresh {mod.title.toLowerCase()} quiz for your level...
          </p>
        </div>
      ) : !finished && current ? (
        <div className="space-y-5">
          {genError && (
            <div className="rounded-2xl border border-[var(--warn-color)] bg-[var(--warn-container)] px-3.5 py-2.5 text-xs text-[var(--on-warn-container)]">
              {genError}
            </div>
          )}

          {/* 5-Level Difficulty Selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            {LEARNING_LEVELS.map((lvl) => {
              const active = quizLevel === lvl.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => {
                    setQuizLevel(lvl.id);
                    if (aiConfigured) void generateAiQuiz(lvl.id);
                  }}
                  className={`rounded-full border px-2.5 py-1 font-mono-tech text-[10px] font-bold transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--nothing-red)] bg-[var(--nothing-red)] text-white'
                      : 'border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container)]'
                  }`}
                >
                  {lvl.short}
                </button>
              );
            })}
          </div>

          {/* Progress */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-xs text-[var(--md-sys-color-on-surface-variant)]">
              <span>
                QUESTION {String(step + 1).padStart(2, '0')} /{' '}
                {String(questions.length).padStart(2, '0')}
              </span>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[var(--md-sys-color-surface-high)] px-2 py-0.5 text-[10px]">
                  {isAiGenerated ? 'AI // GEMINI' : 'CURATED'}
                </span>
                <span>{current.type.toUpperCase()}</span>
              </div>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--md-sys-color-surface-high)]">
              <div
                className="h-full rounded-full bg-[var(--nothing-red)] transition-all"
                style={{ width: `${((step + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>

          <p className="text-lg font-bold leading-snug">{current.question}</p>

          <div className="space-y-2">
            {current.options.map((opt, idx) => {
              const isPicked = chosen === idx;
              const isCorrect = idx === current.correctIndex;
              let cls =
                'border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] hover:bg-[var(--md-sys-color-surface-container)]';

              if (chosen !== null) {
                if (isCorrect) {
                  cls =
                    'border-[var(--safe-color)] bg-[var(--safe-container)] text-[var(--on-safe-container)]';
                } else if (isPicked) {
                  cls =
                    'border-[var(--danger-color)] bg-[var(--danger-container)] text-[var(--on-danger-container)]';
                }
              }

              return (
                <button
                  key={`${current.id}-${idx}`}
                  type="button"
                  onClick={() => handlePick(idx)}
                  className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition-colors cursor-pointer ${cls}`}
                >
                  <span>{opt}</span>
                  {chosen !== null && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  {chosen !== null && isPicked && !isCorrect && (
                    <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {chosen !== null && (
            <div className="m3-tonal-card p-3.5 text-sm">
              <strong>{chosen === current.correctIndex ? '✓ Nice!' : 'Good try:'}</strong>{' '}
              {current.explanation}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => void generateAiQuiz()}
              className="m3-btn m3-btn-tonal !px-3.5 !py-2 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              New AI Quiz
            </button>
            <button
              type="button"
              disabled={chosen === null}
              onClick={handleNext}
              className="m3-btn m3-btn-primary"
            >
              {step < questions.length - 1 ? 'Next Question' : 'See Result'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5 text-center py-2">
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-3xl ${
              earnedBadge
                ? 'bg-[var(--safe-container)] text-[var(--on-safe-container)]'
                : 'bg-[var(--warn-container)] text-[var(--on-warn-container)]'
            }`}
          >
            <Award className="h-8 w-8" aria-hidden="true" />
          </div>

          <div>
            <div className="font-mono-tech text-xs uppercase tracking-widest text-[var(--md-sys-color-on-surface-variant)]">
              SCORE // {correctCount} OF {questions.length}
            </div>
            <h2 className="font-dot text-4xl font-bold mt-1">{finalPct}%</h2>
          </div>

          {earnedBadge ? (
            <div className="rounded-2xl border border-[var(--safe-color)] bg-[var(--safe-container)] p-4 text-sm text-[var(--on-safe-container)]">
              <strong>Badge Unlocked: {mod.badgeName} ({mod.badgeCode})!</strong>
              <p className="mt-1">
                You scored 70% or higher and earned this topic badge on your Dashboard.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--warn-color)] bg-[var(--warn-container)] p-4 text-sm text-[var(--on-warn-container)]">
              Score 70% or higher to unlock the <strong>{mod.badgeName}</strong> badge. Review the
              short lessons and try again!
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button type="button" onClick={resetProgress} className="m3-btn m3-btn-tonal">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Retry Quiz
            </button>
            <button
              type="button"
              onClick={() => void generateAiQuiz()}
              className="m3-btn m3-btn-tonal"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              New AI Quiz
            </button>
            <button type="button" onClick={handleClose} className="m3-btn m3-btn-primary">
              Done
            </button>
          </div>
        </div>
      )}
    </AccessibleDialog>
  );
};
