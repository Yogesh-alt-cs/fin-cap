import React, { useEffect, useRef, useState } from 'react';
import { Moon, ShieldAlert, Sun, X } from 'lucide-react';
import { GLOSSARY_TERMS, GlossaryItem } from '../data/fincapData';

export const SafetyBanner: React.FC<{ onOpenSafety: () => void }> = ({ onOpenSafety }) => (
  <div
    role="region"
    aria-label="Privacy and safety notice"
    className="w-full border-b border-dotted border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-3 py-2 text-xs sm:px-6"
  >
    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 font-medium text-[var(--md-sys-color-on-surface)]">
        <span
          className="inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--nothing-red)]"
          aria-hidden="true"
        />
        <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[var(--nothing-red)]" aria-hidden="true" />
        <span>
          <strong>Privacy guard active.</strong> Never enter real OTPs, UPI PINs, Aadhaar, PAN, or card numbers.
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="font-mono-tech rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
          Educational only · Not advice
        </span>
        <button
          type="button"
          onClick={onOpenSafety}
          className="font-mono-tech text-[11px] underline decoration-dotted underline-offset-4 hover:text-[var(--nothing-red)] cursor-pointer"
        >
          Safety & 1930
        </button>
      </div>
    </div>
  </div>
);

export const ThemeToggle: React.FC = () => {
  const [schemeLabel, setSchemeLabel] = useState<'light dark' | 'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('color-scheme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light dark';
  });

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const val = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'light dark';
        setSchemeLabel(val);
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.setAttribute('content', val);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleToggle = () => {
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const currentRenderedDark =
      schemeLabel === 'dark' || (schemeLabel === 'light dark' && systemDark);
    const target = currentRenderedDark ? 'light' : 'dark';
    const matchesSystem = (target === 'dark') === systemDark;

    try {
      if (matchesSystem) {
        localStorage.removeItem('color-scheme');
      } else {
        localStorage.setItem('color-scheme', target);
      }
    } catch {
      // ignore storage errors
    }

    const nextContent = matchesSystem ? 'light dark' : target;
    setSchemeLabel(nextContent);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', nextContent);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="Toggle color theme"
      title="Switch between Nothing Light and Nothing Dark"
      className="m3-btn m3-btn-tonal !min-h-[40px] !px-3 !py-1.5 text-xs font-mono-tech"
    >
      <span className="theme-icon-light items-center gap-1.5">
        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">DARK</span>
      </span>
      <span className="theme-icon-dark items-center gap-1.5">
        <Sun className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">LIGHT</span>
      </span>
    </button>
  );
};

export const DotProgressRing: React.FC<{
  percent: number;
  size?: number;
  accent?: string;
  label?: string;
}> = ({ percent, size = 64, accent = 'var(--nothing-red)', label }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const dots = 16;
  const radius = size * 0.38;
  const center = size / 2;
  const activeCount = Math.round((clamped / 100) * dots);

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={label ?? `${clamped}% complete`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {Array.from({ length: dots }).map((_, i) => {
          const angle = (i / dots) * Math.PI * 2 - Math.PI / 2;
          const x = center + Math.cos(angle) * radius;
          const y = center + Math.sin(angle) * radius;
          const active = i < activeCount;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={active ? 2.8 : 2.0}
              fill={active ? accent : 'var(--md-sys-color-outline-variant)'}
            />
          );
        })}
      </svg>
      <span className="font-mono-tech absolute text-[11px] font-bold text-[var(--md-sys-color-on-surface)]">
        {clamped}%
      </span>
    </div>
  );
};

export const SegmentedConfidenceMeter: React.FC<{ score: number; segments?: number }> = ({
  score,
  segments = 20,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const lit = Math.round((clamped / 100) * segments);

  return (
    <div className="space-y-2">
      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Money Confidence meter"
      >
        {Array.from({ length: segments }).map((_, i) => {
          const active = i < lit;
          const isTopBand = i >= Math.floor(segments * 0.75);
          return (
            <div
              key={i}
              className="h-5 rounded-full transition-colors"
              style={{
                backgroundColor: active
                  ? isTopBand
                    ? 'var(--nothing-red)'
                    : 'var(--md-sys-color-on-surface)'
                  : 'var(--md-sys-color-surface-high)',
              }}
            />
          );
        })}
      </div>
      <div className="flex justify-between font-mono-tech text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
        <span>0 // STARTING</span>
        <span className="font-bold text-[var(--md-sys-color-on-surface)]">{clamped} / 100</span>
        <span>100 // CONFIDENT</span>
      </div>
    </div>
  );
};

export const AccessibleDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  titleId: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, titleId, children }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);

    // Fallback for browsers without dialog closedby="any"
    let cleanupFallback: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e) && dialog.open) dialog.close();
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="w-full"
    >
      <div className="flex flex-col max-h-[88dvh]">
        <div className="flex items-center justify-between border-b border-dotted border-[var(--md-sys-color-outline-variant)] px-6 py-4">
          <h1 id={titleId} className="font-dot text-xl font-bold tracking-tight">
            {title}
          </h1>
          <form method="dialog">
            <button
              type="submit"
              value="close"
              aria-label="Close dialog"
              className="m3-btn m3-btn-tonal !min-h-[38px] !p-2"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </dialog>
  );
};

export const GlossaryChips: React.FC<{
  terms: string[];
}> = ({ terms }) => {
  const [selected, setSelected] = useState<GlossaryItem | null>(null);

  const matched = terms
    .map((t) =>
      GLOSSARY_TERMS.find((g: GlossaryItem) => g.term.toLowerCase().includes(t.toLowerCase())) ?? {
        term: t,
        category: 'Interest' as const,
        definition: `Key concept covered in this lesson (${t}). Open the Glossary tab for full details.`,
        example: 'Tap any term in FinCap lessons for a quick plain-language reminder.',
      },
    );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
          Tap to define:
        </span>
        {matched.map((item) => {
          const isOpen = selected?.term === item.term;
          return (
            <button
              key={item.term}
              type="button"
              onClick={() => setSelected(isOpen ? null : item)}
              aria-expanded={isOpen}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                isOpen
                  ? 'border-[var(--nothing-red)] bg-[var(--nothing-red-container)] text-[var(--on-nothing-red-container)]'
                  : 'border-dotted border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container)]'
              }`}
            >
              {item.term}
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="m3-tonal-card p-3.5 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[var(--md-sys-color-on-surface)]">{selected.term}</span>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="font-mono-tech text-xs text-[var(--md-sys-color-on-surface-variant)] underline cursor-pointer"
            >
              Hide
            </button>
          </div>
          <p className="mt-1 text-[var(--md-sys-color-on-surface)]">{selected.definition}</p>
          <p className="mt-1.5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
            <strong>Example:</strong> {selected.example}
          </p>
        </div>
      )}
    </div>
  );
};
