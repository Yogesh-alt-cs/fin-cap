import React, { useEffect, useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { LEARNING_LEVELS, LearningLevel, normalizeLearningLevel } from '../data/fincapData';
import { AccessibleDialog } from './NothingPrimitives';

export interface UserProfile {
  name: string;
  level: LearningLevel;
  goal: 'Save' | 'Avoid scams' | 'Understand loans' | 'Everything';
  language: 'English' | 'Hindi (Preview)' | 'Telugu (Preview)';
  onboarded: boolean;
}

export const OnboardingDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  onSave: (next: Partial<UserProfile>) => void;
}> = ({ open, onClose, profile, onSave }) => {
  const [name, setName] = useState(profile.name);
  const [level, setLevel] = useState<LearningLevel>(normalizeLearningLevel(profile.level));
  const [goal, setGoal] = useState<UserProfile['goal']>(profile.goal);
  const [language, setLanguage] = useState<UserProfile['language']>(profile.language);

  useEffect(() => {
    if (open) {
      setName(profile.name);
      setLevel(normalizeLearningLevel(profile.level));
      setGoal(profile.goal);
      setLanguage(profile.language);
    }
  }, [open, profile]);

  const handleFinish = () => {
    onSave({
      name: name.trim() || 'Learner',
      level,
      goal,
      language,
      onboarded: true,
    });
    onClose();
  };

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      title="PROFILE SETUP"
      titleId="onboarding-dialog-title"
    >
      <div className="space-y-6">
        <p className="text-sm text-[var(--md-sys-color-on-surface-variant)]">
          Set your name and comfort level so the Gemini AI Tutor adapts explanations to you.
        </p>

        <label className="block space-y-1.5">
          <span className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--md-sys-color-on-surface)]">
            00 // Display Name
          </span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your first name"
            className="w-full rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-4 py-2.5 text-sm"
          />
        </label>

        <fieldset className="space-y-2.5">
          <legend className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--md-sys-color-on-surface)]">
            01 // Choose your difficulty level (1 to 5)
          </legend>
          <div className="grid grid-cols-1 gap-2">
            {LEARNING_LEVELS.map((opt) => {
              const active = level === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLevel(opt.id)}
                  aria-pressed={active}
                  className={`m3-card flex items-center justify-between px-4 py-2.5 text-left text-sm font-semibold cursor-pointer ${
                    active
                      ? '!border-[var(--nothing-red)] !bg-[var(--nothing-red-container)] text-[var(--on-nothing-red-container)]'
                      : 'hover:bg-[var(--md-sys-color-surface-container)]'
                  }`}
                >
                  <div>
                    <div>{opt.id}</div>
                    <div className="text-xs font-normal opacity-80">{opt.desc}</div>
                  </div>
                  {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-2.5">
          <legend className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--md-sys-color-on-surface)]">
            02 // What is your top goal today?
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {(['Save', 'Avoid scams', 'Understand loans', 'Everything'] as const).map((opt) => {
              const active = goal === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setGoal(opt)}
                  aria-pressed={active}
                  className={`rounded-2xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--md-sys-color-on-surface)] bg-[var(--md-sys-color-on-surface)] text-[var(--md-sys-color-surface)]'
                      : 'border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] hover:bg-[var(--md-sys-color-surface-container)]'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-2.5">
          <legend className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--md-sys-color-on-surface)]">
            03 // Preferred language
          </legend>
          <div className="flex flex-wrap gap-2">
            {(['English', 'Hindi (Preview)', 'Telugu (Preview)'] as const).map((lang) => {
              const active = language === lang;
              const isFuture = lang !== 'English';
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  aria-pressed={active}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold cursor-pointer ${
                    active
                      ? 'border-[var(--nothing-red)] bg-[var(--nothing-red)] text-white'
                      : 'border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)]'
                  }`}
                >
                  {lang} {isFuture ? '· Coming soon' : ''}
                </button>
              );
            })}
          </div>
        </fieldset>

        <hr className="nothing-divider" />

        <div className="flex items-center justify-end gap-3">
          <button type="button" onClick={onClose} className="m3-btn m3-btn-tonal">
            Cancel
          </button>
          <button type="button" onClick={handleFinish} className="m3-btn m3-btn-red">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Save Profile
          </button>
        </div>
      </div>
    </AccessibleDialog>
  );
};
