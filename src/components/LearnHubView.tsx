import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Landmark,
  Lightbulb,
  Percent,
  PiggyBank,
  Play,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { MODULES, ModuleId } from '../data/fincapData';
import { DotProgressRing, GlossaryChips } from './NothingPrimitives';

const MODULE_ICONS: Record<ModuleId, React.ReactNode> = {
  interest: <Percent className="h-5 w-5" aria-hidden="true" />,
  budgeting: <PiggyBank className="h-5 w-5" aria-hidden="true" />,
  credit: <CreditCard className="h-5 w-5" aria-hidden="true" />,
  safety: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
  banking: <Landmark className="h-5 w-5" aria-hidden="true" />,
  investing: <TrendingUp className="h-5 w-5" aria-hidden="true" />,
};

export const LearnHubView: React.FC<{
  selectedModuleId: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  completedLessons: Record<string, boolean>;
  onCompleteLesson: (lessonId: string) => void;
  quizScores: Record<string, number>;
  onStartQuiz: (moduleId: ModuleId) => void;
  onTryToolForModule: (moduleId: ModuleId) => void;
  onAskTutorAboutLesson: (lessonTitle: string, moduleId: ModuleId) => void;
}> = ({
  selectedModuleId,
  onSelectModule,
  completedLessons,
  onCompleteLesson,
  quizScores,
  onStartQuiz,
  onTryToolForModule,
  onAskTutorAboutLesson,
}) => {
  const [activeLessonIndex, setActiveLessonIndex] = useState<number | null>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  const mod = MODULES.find((m) => m.id === selectedModuleId) ?? MODULES[0];
  const lesson = activeLessonIndex !== null ? mod.lessons[activeLessonIndex] : null;

  const doneCount = mod.lessons.filter((l) => completedLessons[l.id]).length;
  const modPercent = Math.round((doneCount / mod.lessons.length) * 100);

  const handleSelectModule = (id: ModuleId) => {
    onSelectModule(id);
    setActiveLessonIndex(0);
  };

  const handleAnswerCheck = (lessonId: string, optionIdx: number, correctIdx: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [lessonId]: optionIdx }));
    if (optionIdx === correctIdx) {
      onCompleteLesson(lessonId);
    }
  };

  return (
    <div className="space-y-6">
      {/* Module Switcher Pills (Material 3 Segmented / Filter Chips + Nothing Dots) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[var(--md-sys-color-on-surface-variant)]">
            LEARN HUB // 2-MIN LESSONS
          </p>
          <h1 className="font-dot text-2xl font-bold sm:text-3xl">CURATED MODULES</h1>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Topic modules">
          {MODULES.map((m) => {
            const active = m.id === mod.id;
            const mDone = m.lessons.filter((l) => completedLessons[l.id]).length;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectModule(m.id)}
                className={`m3-btn !min-h-[40px] !px-4 !py-2 text-xs sm:text-sm ${
                  active ? 'm3-btn-primary' : 'm3-btn-tonal'
                }`}
              >
                {MODULE_ICONS[m.id]}
                <span>{m.title}</span>
                <span className="font-mono-tech opacity-75">
                  {mDone}/{m.lessons.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Lesson Playlist (Left) + Active Lesson Card (Right) */}
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Left Rail: Module Progress + Lesson List */}
        <aside className="space-y-4">
          <div className="m3-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-mono-tech text-[11px] font-bold uppercase tracking-widest text-[var(--md-sys-color-on-surface-variant)]">
                  {mod.code}
                </div>
                <h2 className="text-lg font-extrabold">{mod.title}</h2>
              </div>
              <DotProgressRing percent={modPercent} size={58} accent={mod.accentToken} />
            </div>

            <p className="text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
              {mod.subtitle}
            </p>

            <hr className="nothing-divider" />

            <ul className="space-y-2" aria-label={`${mod.title} lessons`}>
              {mod.lessons.map((item, idx) => {
                const isSelected = activeLessonIndex === idx;
                const isDone = Boolean(completedLessons[item.id]);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setActiveLessonIndex(idx)}
                      aria-current={isSelected ? 'step' : undefined}
                      className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[var(--md-sys-color-on-surface)] bg-[var(--md-sys-color-surface-container)] font-bold'
                          : 'border-transparent hover:bg-[var(--md-sys-color-surface-container)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono-tech text-xs text-[var(--md-sys-color-on-surface-variant)]">
                          0{idx + 1}
                        </span>
                        <span className="truncate">{item.title}</span>
                      </div>
                      {isDone ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[var(--safe-color)]"
                          aria-label="Completed"
                        />
                      ) : (
                        <span className="font-mono-tech text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                          {item.duration}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              onClick={() => onStartQuiz(mod.id)}
              className="m3-btn m3-btn-red w-full"
            >
              <Award className="h-4 w-4" aria-hidden="true" />
              {typeof quizScores[mod.id] === 'number'
                ? `Retake Quiz (${quizScores[mod.id]}%)`
                : 'Take 10-Question Quiz'}
            </button>
          </div>
        </aside>

        {/* Right: Single Idea Per Screen Lesson Card */}
        {lesson && activeLessonIndex !== null && (
          <article className="m3-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dotted border-[var(--md-sys-color-outline-variant)] pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-mono-tech text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  <span>
                    LESSON 0{activeLessonIndex + 1} / 0{mod.lessons.length}
                  </span>
                  <span>·</span>
                  <span>{lesson.duration} READ</span>
                </div>
                <h2 className="font-dot text-2xl font-bold sm:text-3xl">{lesson.title}</h2>
              </div>

              <button
                type="button"
                onClick={() => onAskTutorAboutLesson(lesson.title, mod.id)}
                className="m3-btn m3-btn-tonal !min-h-[38px] !px-3.5 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--nothing-red)]" aria-hidden="true" />
                Ask Tutor
              </button>
            </div>

            {/* Plain-language highlight summary */}
            <div className="rounded-2xl bg-[var(--md-sys-color-surface-container)] px-4 py-3 text-sm font-semibold">
              {lesson.summary}
            </div>

            {/* Body Copy */}
            <div className="space-y-3 text-base leading-relaxed text-[var(--md-sys-color-on-surface)]">
              {lesson.body.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            {/* Real-Life ₹ Example Card */}
            <div className="m3-tonal-card p-4 sm:p-5 space-y-1.5">
              <div className="flex items-center gap-2 font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--trust-blue)]">
                <Lightbulb className="h-4 w-4" aria-hidden="true" />
                Real-Life ₹ Example
              </div>
              <p className="text-sm leading-relaxed">{lesson.example}</p>
            </div>

            {/* Key Facts & Takeaways (when available) */}
            {lesson.keyTakeaways && lesson.keyTakeaways.length > 0 && (
              <div className="rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] p-4 sm:p-5 space-y-2.5">
                <div className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
                  KEY FACTS &amp; GUIDELINES
                </div>
                <ul className="space-y-2 text-sm leading-relaxed">
                  {lesson.keyTakeaways.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--safe-color)]"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* How to Use This Today */}
            {lesson.howToUse && (
              <div className="rounded-2xl border border-[var(--safe-color)]/40 bg-[var(--safe-container)]/60 p-4 text-sm text-[var(--on-safe-container)]">
                <div className="font-mono-tech text-[11px] font-bold uppercase tracking-wider mb-1">
                  HOW TO USE THIS TODAY
                </div>
                <p className="leading-relaxed">{lesson.howToUse}</p>
              </div>
            )}

            {/* Tap-to-define Glossary Chips */}
            <GlossaryChips terms={lesson.terms} />

            {/* Course Study Links & Ask AI */}
            {mod.studyResources && mod.studyResources.length > 0 && (
              <div className="rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--trust-blue)]">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    STUDY RESOURCES &amp; OFFICIAL LINKS
                  </div>
                  <span className="font-mono-tech text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                    READ MORE OR ASK AI
                  </span>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {mod.studyResources.map((res) => (
                    <div
                      key={res.title}
                      className="rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-3.5 flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1">
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--trust-blue)] hover:underline"
                        >
                          <span>{res.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                        <div className="font-mono-tech text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                          {res.source}
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                          {res.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="m3-btn m3-btn-outlined !min-h-[32px] !px-3 !py-1 text-[11px]"
                        >
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          Study Link
                        </a>
                        <button
                          type="button"
                          onClick={() => onAskTutorAboutLesson(res.title, mod.id)}
                          className="m3-btn m3-btn-tonal !min-h-[32px] !px-3 !py-1 text-[11px]"
                        >
                          <Sparkles className="h-3 w-3 text-[var(--nothing-red)]" aria-hidden="true" />
                          Ask AI
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Try It Interactive Launcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-4">
              <div className="space-y-0.5">
                <div className="font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[var(--nothing-red)]">
                  TRY IT YOURSELF
                </div>
                <p className="text-sm text-[var(--md-sys-color-on-surface-variant)]">
                  {lesson.tryItHint}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onTryToolForModule(mod.id)}
                className="m3-btn m3-btn-outlined !min-h-[40px] text-xs"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Open Interactive Tool
              </button>
            </div>

            {/* Check Yourself Inline Question */}
            <div className="space-y-3 rounded-3xl border border-dotted border-[var(--md-sys-color-outline)] p-5">
              <div className="font-mono-tech text-xs font-bold uppercase tracking-widest text-[var(--md-sys-color-on-surface-variant)]">
                CHECK YOURSELF
              </div>
              <p className="text-base font-bold">{lesson.checkQuestion.question}</p>

              <div className="grid gap-2">
                {lesson.checkQuestion.options.map((opt, idx) => {
                  const chosen = selectedAnswers[lesson.id];
                  const isPicked = chosen === idx;
                  const isCorrect = idx === lesson.checkQuestion.correctIndex;
                  const answered = typeof chosen === 'number';

                  let stateStyle =
                    'border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] hover:bg-[var(--md-sys-color-surface-container)]';
                  if (answered && isPicked && isCorrect) {
                    stateStyle =
                      'border-[var(--safe-color)] bg-[var(--safe-container)] text-[var(--on-safe-container)]';
                  } else if (answered && isPicked && !isCorrect) {
                    stateStyle =
                      'border-[var(--danger-color)] bg-[var(--danger-container)] text-[var(--on-danger-container)]';
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        handleAnswerCheck(lesson.id, idx, lesson.checkQuestion.correctIndex)
                      }
                      className={`rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer ${stateStyle}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {typeof selectedAnswers[lesson.id] === 'number' && (
                <div
                  className={`rounded-2xl px-4 py-2.5 text-sm font-medium ${
                    selectedAnswers[lesson.id] === lesson.checkQuestion.correctIndex
                      ? 'bg-[var(--safe-container)] text-[var(--on-safe-container)]'
                      : 'bg-[var(--warn-container)] text-[var(--on-warn-container)]'
                  }`}
                >
                  {selectedAnswers[lesson.id] === lesson.checkQuestion.correctIndex
                    ? '✓ Correct! '
                    : 'Not quite — '}
                  {lesson.checkQuestion.explanation}
                </div>
              )}
            </div>

            {/* Footer Prev / Next + Mark Done */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dotted border-[var(--md-sys-color-outline-variant)] pt-4">
              <button
                type="button"
                disabled={activeLessonIndex === 0}
                onClick={() => setActiveLessonIndex(Math.max(0, activeLessonIndex - 1))}
                className="m3-btn m3-btn-tonal"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {!completedLessons[lesson.id] && (
                  <button
                    type="button"
                    onClick={() => onCompleteLesson(lesson.id)}
                    className="m3-btn m3-btn-outlined"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Mark Complete
                  </button>
                )}

                {activeLessonIndex < mod.lessons.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      onCompleteLesson(lesson.id);
                      setActiveLessonIndex(activeLessonIndex + 1);
                    }}
                    className="m3-btn m3-btn-primary"
                  >
                    Next Lesson
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onCompleteLesson(lesson.id);
                      onStartQuiz(mod.id);
                    }}
                    className="m3-btn m3-btn-red"
                  >
                    <Award className="h-4 w-4" aria-hidden="true" />
                    Start Module Quiz
                  </button>
                )}
              </div>
            </div>
          </article>
        )}
      </div>
    </div>
  );
};
