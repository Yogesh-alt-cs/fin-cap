import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { requestScamAnalysis } from '../utils/aiClient';
import {
  detectSensitiveData,
  ScamAnalysis,
  SensitiveCheckResult,
} from '../utils/safetyGuardrails';

export const ScamCheckView: React.FC = () => {
  const [message, setMessage] = useState('');
  const [sensitiveBlock, setSensitiveBlock] = useState<SensitiveCheckResult | null>(null);
  const [result, setResult] = useState<ScamAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    const check = detectSensitiveData(message);
    if (check.blocked) {
      setSensitiveBlock(check);
      setResult(null);
      setApiError(null);
      return;
    }
    setSensitiveBlock(null);
    setApiError(null);
    if (!message.trim()) return;

    setLoading(true);
    try {
      const analysis = await requestScamAnalysis(message);
      setResult(analysis);
    } catch (err) {
      setResult(null);
      setApiError(err instanceof Error ? err.message : 'Unable to reach Gemini Scam Check.');
    } finally {
      setLoading(false);
    }
  };

  const riskBadge =
    result?.risk_level === 'likely_scam'
      ? {
          label: 'LIKELY SCAM',
          icon: ShieldAlert,
          cls: 'border-[var(--danger-color)] bg-[var(--danger-container)] text-[var(--on-danger-container)]',
        }
      : result?.risk_level === 'suspicious'
        ? {
            label: 'SUSPICIOUS — CHECK CAREFULLY',
            icon: AlertTriangle,
            cls: 'border-[var(--warn-color)] bg-[var(--warn-container)] text-[var(--on-warn-container)]',
          }
        : {
            label: 'NO OBVIOUS FLAGS (VERIFY ANYWAY)',
            icon: CheckCircle2,
            cls: 'border-[var(--safe-color)] bg-[var(--safe-container)] text-[var(--on-safe-container)]',
          };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
      <section className="m3-card p-6 space-y-4">
        <div>
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[var(--md-sys-color-on-surface-variant)]">
            GEMINI AI // DIGITAL PAYMENT SAFETY
          </p>
          <h1 className="font-dot text-2xl font-bold">SCAM CHECK ANALYSER</h1>
        </div>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-[var(--md-sys-color-on-surface-variant)]">
            Paste a suspicious SMS, WhatsApp, or call script (remove any real phone numbers, OTPs,
            PINs, or personal details first).
          </span>
          <textarea
            rows={6}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Paste the message here to analyse with Gemini AI..."
            className="w-full rounded-3xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-4 text-sm leading-relaxed"
          />
        </label>

        {sensitiveBlock?.blocked && (
          <div
            role="alert"
            className="rounded-2xl border-2 border-[var(--danger-color)] bg-[var(--danger-container)] p-4 text-sm text-[var(--on-danger-container)] space-y-1"
          >
            <div className="flex items-center gap-2 font-bold">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              Blocked Client-Side ({sensitiveBlock.matchedType})
            </div>
            <p>{sensitiveBlock.reason}</p>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-[var(--warn-color)] bg-[var(--warn-container)] p-4 text-xs text-[var(--on-warn-container)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{apiError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={!message.trim() || loading}
            onClick={handleAnalyze}
            className="m3-btn m3-btn-red"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
            {loading ? 'Analysing with Gemini...' : 'Analyse Message'}
          </button>
          <span className="font-mono-tech text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
            OTPs, PINs &amp; cards blocked before sending
          </span>
        </div>
      </section>

      <section className="m3-card p-6 flex flex-col justify-between space-y-4">
        {!result ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center py-8 space-y-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-[var(--md-sys-color-surface-container)]">
              <ShieldCheck className="h-7 w-7 text-[var(--nothing-red)]" aria-hidden="true" />
            </div>
            <h2 className="font-dot text-lg font-bold">PASTE A MESSAGE TO CHECK</h2>
            <p className="max-w-sm text-sm text-[var(--md-sys-color-on-surface-variant)]">
              Gemini analyses urgency tactics, OTP/PIN requests, phishing links, screen-sharing app
              requests, and UPI collect traps.
            </p>
            <div className="m3-tonal-card flex items-center gap-2 px-4 py-2 text-xs font-semibold">
              <PhoneCall className="h-4 w-4 text-[var(--nothing-red)]" aria-hidden="true" />
              Already scammed? Call your bank + dial <strong>1930</strong> immediately.
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-mono-tech text-xs font-bold ${riskBadge.cls}`}
            >
              <riskBadge.icon className="h-4 w-4" aria-hidden="true" />
              {riskBadge.label}
            </div>

            <div className="space-y-1.5">
              <h2 className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
                WHY THIS MATTERS
              </h2>
              <p className="text-sm leading-relaxed">{result.explanation}</p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
                RED FLAGS FOUND
              </h3>
              <ul className="space-y-1 text-sm">
                {result.red_flags.map((flag) => (
                  <li key={flag} className="flex items-start gap-2">
                    <span className="text-[var(--nothing-red)] font-bold">•</span>
                    <span>{flag}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="m3-tonal-card p-4 space-y-1.5">
              <h3 className="font-mono-tech text-xs font-bold uppercase tracking-wider">
                WHAT TO DO NOW
              </h3>
              <ul className="space-y-1 text-xs leading-relaxed">
                {result.what_to_do.map((step) => (
                  <li key={step}>→ {step}</li>
                ))}
              </ul>
            </div>

            <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
              {result.confidence_note}
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
