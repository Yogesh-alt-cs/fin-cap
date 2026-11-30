import React, { useMemo, useState } from 'react';
import { PhoneCall, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { GLOSSARY_TERMS, GlossaryItem } from '../data/fincapData';

export const GlossarySafetyView: React.FC<{
  onResetAllData: () => void;
}> = ({ onResetAllData }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | 'Interest' | 'Budgeting' | 'Credit' | 'Safety'>(
    'All',
  );
  const [deletedNotice, setDeletedNotice] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((item: GlossaryItem) => {
      const catMatch = category === 'All' || item.category === category;
      const textMatch =
        !q ||
        item.term.toLowerCase().includes(q) ||
        item.definition.toLowerCase().includes(q) ||
        item.example.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [query, category]);

  const handleDelete = () => {
    onResetAllData();
    setDeletedNotice(true);
    setTimeout(() => setDeletedNotice(false), 3000);
  };

  return (
    <div className="space-y-8">
      {/* Safety & Privacy Banner Card (PRD Appendix C + Section 11) */}
      <section className="m3-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[var(--nothing-red)]">
              ABOUT // SAFETY & PRIVACY
            </p>
            <h1 className="font-dot text-2xl font-bold sm:text-3xl">
              HOW FINCAP PROTECTS YOU
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--safe-color)] bg-[var(--safe-container)] px-3.5 py-1 text-xs font-bold text-[var(--on-safe-container)]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Dummy Data Only
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="m3-tonal-card p-4 space-y-1.5 text-sm">
            <div className="font-mono-tech text-xs font-bold uppercase text-[var(--nothing-red)]">
              RULE 01 // UPI PIN
            </div>
            <p>
              Your UPI PIN is only for <strong>sending</strong> money. You never need a PIN or QR
              scan to receive money.
            </p>
          </div>
          <div className="m3-tonal-card p-4 space-y-1.5 text-sm">
            <div className="font-mono-tech text-xs font-bold uppercase text-[var(--nothing-red)]">
              RULE 02 // SECRETS
            </div>
            <p>
              Banks and genuine apps never ask for your OTP, PIN, or CVV on a phone call or chat.
            </p>
          </div>
          <div className="m3-tonal-card p-4 space-y-1.5 text-sm">
            <div className="font-mono-tech text-xs font-bold uppercase text-[var(--nothing-red)]">
              RULE 03 // HELPLINE 1930
            </div>
            <p className="flex items-start gap-2">
              <PhoneCall className="h-4 w-4 shrink-0 mt-0.5 text-[var(--nothing-red)]" />
              <span>
                If you think you were scammed, contact your bank right away and dial{' '}
                <strong>1930</strong>.
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dotted border-[var(--md-sys-color-outline-variant)] pt-4 text-xs text-[var(--md-sys-color-on-surface-variant)]">
          <span>
            FinCap is built for education (Team Vortex · VIDYUTH 1.0). It does not provide
            financial, tax, investment, or legal advice.
          </span>

          <button type="button" onClick={handleDelete} className="m3-btn m3-btn-tonal text-xs">
            <Trash2 className="h-3.5 w-3.5 text-[var(--danger-color)]" aria-hidden="true" />
            {deletedNotice ? 'Local progress cleared!' : 'Delete my local progress'}
          </button>
        </div>
      </section>

      {/* 40+ Term Glossary */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[var(--md-sys-color-on-surface-variant)]">
              PLAIN-LANGUAGE DICTIONARY // {GLOSSARY_TERMS.length} TERMS
            </p>
            <h2 className="font-dot text-2xl font-bold">FINANCIAL GLOSSARY</h2>
          </div>

          <div className="relative w-full sm:w-80">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--md-sys-color-on-surface-variant)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search glossary terms"
              placeholder="Search APR, EMI, KYC, BNPL..."
              className="w-full rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-low)] py-2.5 pl-10 pr-4 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['All', 'Interest', 'Budgeting', 'Credit', 'Safety'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              aria-pressed={category === cat}
              className={`m3-btn !min-h-[36px] !px-4 !py-1.5 text-xs ${
                category === cat ? 'm3-btn-primary' : 'm3-btn-tonal'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item: GlossaryItem) => (
            <article key={item.term} className="m3-card p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold">{item.term}</h3>
                <span className="font-mono-tech rounded-full bg-[var(--md-sys-color-surface-container)] px-2.5 py-0.5 text-[10px] uppercase">
                  {item.category}
                </span>
              </div>
              <p className="text-sm text-[var(--md-sys-color-on-surface)]">{item.definition}</p>
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                <strong>Example:</strong> {item.example}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
