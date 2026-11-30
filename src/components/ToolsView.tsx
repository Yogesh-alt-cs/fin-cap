import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  Check,
  Loader2,
  PieChart,
  Save,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { ExplainResultResponse, requestResultExplanation } from '../utils/aiClient';
import { calculateEmi, calculateInterest, formatINR } from '../utils/calculators';

export type ToolTab = 'interest' | 'emi' | 'budget';

export interface SavedBudget {
  id: string;
  label: string;
  income: number;
  categories: Record<string, number>;
  savedAt: string;
}

export const ToolsView: React.FC<{
  activeTool: ToolTab;
  onChangeTool: (tool: ToolTab) => void;
  onSaveBudget: (budget: SavedBudget) => void;
  onToolUsed?: (tool: ToolTab) => void;
}> = ({ activeTool, onChangeTool, onSaveBudget, onToolUsed }) => {
  // Interest Calculator state (starts blank/zero until user enters numbers)
  const [principal, setPrincipal] = useState<number>(0);
  const [rate, setRate] = useState<number>(0);
  const [years, setYears] = useState<number>(5);
  const [compounding, setCompounding] = useState<1 | 4 | 12>(1);
  const [interestAi, setInterestAi] = useState<ExplainResultResponse | null>(null);
  const [interestAiLoading, setInterestAiLoading] = useState(false);
  const [interestAiError, setInterestAiError] = useState<string | null>(null);
  const [hoveredYearIdx, setHoveredYearIdx] = useState<number | null>(null);

  // EMI Calculator state
  const [loanAmount, setLoanAmount] = useState<number>(0);
  const [loanRate, setLoanRate] = useState<number>(0);
  const [tenureMonths, setTenureMonths] = useState<number>(12);
  const [emiAi, setEmiAi] = useState<ExplainResultResponse | null>(null);
  const [emiAiLoading, setEmiAiLoading] = useState(false);
  const [emiAiError, setEmiAiError] = useState<string | null>(null);

  // Budget Planner state
  const [budgetLabel, setBudgetLabel] = useState('');
  const [income, setIncome] = useState<number>(0);
  const [categories, setCategories] = useState<Record<string, number>>({
    rent: 0,
    food: 0,
    transport: 0,
    subscriptions: 0,
    fun: 0,
    savings: 0,
  });
  const [budgetSavedNotice, setBudgetSavedNotice] = useState(false);
  const [budgetAi, setBudgetAi] = useState<ExplainResultResponse | null>(null);
  const [budgetAiLoading, setBudgetAiLoading] = useState(false);
  const [budgetAiError, setBudgetAiError] = useState<string | null>(null);

  const interestResult = useMemo(
    () => calculateInterest(principal, rate, years, compounding),
    [principal, rate, years, compounding],
  );

  const emiResult = useMemo(
    () => calculateEmi(loanAmount, loanRate, tenureMonths),
    [loanAmount, loanRate, tenureMonths],
  );

  const budgetAnalysis = useMemo(() => {
    const needs = (categories.rent || 0) + (categories.food || 0) + (categories.transport || 0);
    const wants = (categories.subscriptions || 0) + (categories.fun || 0);
    const savings = categories.savings || 0;
    const allocated = needs + wants + savings;
    const remaining = income - allocated;
    const denom = Math.max(1, income);
    const needsPct = income > 0 ? Math.round((needs / denom) * 100) : 0;
    const wantsPct = income > 0 ? Math.round((wants / denom) * 100) : 0;
    const savingsPct = income > 0 ? Math.round((savings / denom) * 100) : 0;

    return { needs, wants, savings, allocated, remaining, needsPct, wantsPct, savingsPct };
  }, [income, categories]);

  const explainInterest = async () => {
    setInterestAiLoading(true);
    setInterestAiError(null);
    try {
      const res = await requestResultExplanation('interest', {
        principal,
        annualRatePercent: rate,
        years,
        compoundingPerYear: compounding,
        simpleFinal: interestResult.simpleFinal,
        compoundFinal: interestResult.compoundFinal,
        difference: interestResult.difference,
      });
      setInterestAi(res);
    } catch (err) {
      setInterestAiError(err instanceof Error ? err.message : 'Unable to reach Gemini AI.');
    } finally {
      setInterestAiLoading(false);
    }
  };

  const explainEmi = async () => {
    setEmiAiLoading(true);
    setEmiAiError(null);
    try {
      const res = await requestResultExplanation('emi', {
        loanAmount,
        annualRatePercent: loanRate,
        tenureMonths,
        monthlyEmi: emiResult.monthlyEmi,
        totalInterest: emiResult.totalInterest,
        totalPayment: emiResult.totalPayment,
      });
      setEmiAi(res);
    } catch (err) {
      setEmiAiError(err instanceof Error ? err.message : 'Unable to reach Gemini AI.');
    } finally {
      setEmiAiLoading(false);
    }
  };

  const explainBudget = async () => {
    setBudgetAiLoading(true);
    setBudgetAiError(null);
    try {
      const res = await requestResultExplanation('budget', {
        monthlyIncome: income,
        categories,
        needsPercent: budgetAnalysis.needsPct,
        wantsPercent: budgetAnalysis.wantsPct,
        savingsPercent: budgetAnalysis.savingsPct,
        remaining: budgetAnalysis.remaining,
      });
      setBudgetAi(res);
    } catch (err) {
      setBudgetAiError(err instanceof Error ? err.message : 'Unable to reach Gemini AI.');
    } finally {
      setBudgetAiLoading(false);
    }
  };

  const handleSaveCurrentBudget = () => {
    if (income <= 0) return;
    onSaveBudget({
      id: `bud-${Date.now()}`,
      label: budgetLabel.trim() || 'Monthly Budget',
      income,
      categories: { ...categories },
      savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    setBudgetSavedNotice(true);
    setTimeout(() => setBudgetSavedNotice(false), 2600);
  };

  const formatCompactINR = (val: number) => {
    if (val >= 10_000_000) return `₹${(val / 10_000_000).toFixed(1).replace(/\.0$/, '')}Cr`;
    if (val >= 100_000) return `₹${(val / 100_000).toFixed(1).replace(/\.0$/, '')}L`;
    if (val >= 1_000) return `₹${(val / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
    return `₹${Math.round(val)}`;
  };

  const maxChartVal = Math.max(
    1,
    ...interestResult.yearlyPoints.map((p) => Math.max(p.compoundAmount, p.simpleAmount)),
  );
  const chartW = 560;
  const chartH = 240;
  const padLeft = 58;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = chartW - padLeft - padRight;
  const plotH = chartH - padTop - padBottom;

  const getCoord = (idx: number, val: number) => {
    const x = padLeft + (idx / Math.max(1, interestResult.yearlyPoints.length - 1)) * plotW;
    const y = padTop + plotH - (val / maxChartVal) * plotH;
    return { x, y };
  };

  const toPoint = (idx: number, val: number) => {
    const { x, y } = getCoord(idx, val);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };

  const compoundPath = interestResult.yearlyPoints
    .map((p, idx) => toPoint(idx, p.compoundAmount))
    .join(' ');
  const simplePath = interestResult.yearlyPoints
    .map((p, idx) => toPoint(idx, p.simpleAmount))
    .join(' ');

  const compoundAreaPath =
    interestResult.yearlyPoints.length > 0
      ? [
          `M ${getCoord(0, interestResult.yearlyPoints[0].compoundAmount).x.toFixed(1)},${(padTop + plotH).toFixed(1)}`,
          ...interestResult.yearlyPoints.map((p, idx) => `L ${toPoint(idx, p.compoundAmount)}`),
          `L ${getCoord(interestResult.yearlyPoints.length - 1, interestResult.yearlyPoints[interestResult.yearlyPoints.length - 1].compoundAmount).x.toFixed(1)},${(padTop + plotH).toFixed(1)}`,
          'Z',
        ].join(' ')
      : '';

  const activeIdx =
    hoveredYearIdx !== null && hoveredYearIdx < interestResult.yearlyPoints.length
      ? hoveredYearIdx
      : null;
  const activePoint = activeIdx !== null ? interestResult.yearlyPoints[activeIdx] : null;
  const xLabelStep =
    interestResult.yearlyPoints.length <= 8
      ? 1
      : Math.ceil(interestResult.yearlyPoints.length / 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[var(--md-sys-color-on-surface-variant)]">
            INTERACTIVE TOOLS // DETERMINISTIC MATH + GEMINI EXPLAINER
          </p>
          <h1 className="font-dot text-2xl font-bold sm:text-3xl">CALCULATORS &amp; PLANNER</h1>
        </div>

        <div
          className="inline-flex flex-wrap gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-1.5"
          role="tablist"
          aria-label="Financial calculators"
        >
          {[
            { id: 'interest' as const, label: 'Interest', icon: TrendingUp },
            { id: 'emi' as const, label: 'EMI Loan', icon: Calculator },
            { id: 'budget' as const, label: '50/30/20 Budget', icon: PieChart },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTool === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTool(tab.id)}
                className={`m3-btn !min-h-[38px] !px-4 !py-1.5 text-xs sm:text-sm ${
                  active
                    ? 'm3-btn-primary'
                    : 'bg-transparent hover:bg-[var(--md-sys-color-surface-container)]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TOOL 1: INTEREST CALCULATOR */}
      {activeTool === 'interest' && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
          <section className="m3-card p-6 space-y-5">
            <h2 className="font-dot text-xl font-bold">INTEREST CALCULATOR</h2>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-sm font-semibold">
                <span>Principal Amount (₹)</span>
                <span className="font-mono-tech font-bold">{formatINR(principal)}</span>
              </div>
              <input
                type="number"
                min={0}
                step={500}
                value={principal || ''}
                placeholder="Enter amount (e.g. 10000)"
                onChange={(e) => {
                  setPrincipal(Math.max(0, Number(e.target.value) || 0));
                  setInterestAi(null);
                }}
                className="w-full rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-4 py-2.5 text-sm font-mono-tech"
              />
            </label>

            <div className="space-y-1.5">
              <div className="flex justify-between text-sm font-semibold">
                <label htmlFor="int-rate">Annual Interest Rate (%)</label>
                <span className="font-mono-tech font-bold">{rate}% p.a.</span>
              </div>
              <input
                id="int-rate"
                type="range"
                min={0}
                max={24}
                step={0.5}
                value={rate}
                onChange={(e) => {
                  setRate(Number(e.target.value));
                  setInterestAi(null);
                }}
                className="fincap-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-sm font-semibold">
                <label htmlFor="int-years">Time Period</label>
                <span className="font-mono-tech font-bold">{years} years</span>
              </div>
              <input
                id="int-years"
                type="range"
                min={5}
                max={30}
                step={1}
                value={years}
                onChange={(e) => {
                  setYears(Number(e.target.value));
                  setInterestAi(null);
                  onToolUsed?.('interest');
                }}
                className="fincap-slider"
              />
              <div className="flex justify-between font-mono-tech text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                <span>5 yrs</span>
                <span>15 yrs</span>
                <span>30 yrs</span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-semibold">Compounding Frequency</span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { n: 1 as const, label: 'Yearly' },
                  { n: 4 as const, label: 'Quarterly' },
                  { n: 12 as const, label: 'Monthly' },
                ].map((opt) => (
                  <button
                    key={opt.n}
                    type="button"
                    onClick={() => {
                      setCompounding(opt.n);
                      setInterestAi(null);
                    }}
                    aria-pressed={compounding === opt.n}
                    className={`rounded-2xl border py-2 text-xs font-semibold cursor-pointer ${
                      compounding === opt.n
                        ? 'border-[var(--md-sys-color-on-surface)] bg-[var(--md-sys-color-on-surface)] text-[var(--md-sys-color-surface)]'
                        : 'border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={principal <= 0 || interestAiLoading}
              onClick={explainInterest}
              className="m3-btn m3-btn-red w-full"
            >
              {interestAiLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              {interestAiLoading ? 'Asking Gemini...' : 'Explain my result with AI'}
            </button>
          </section>

          <section className="m3-card p-6 space-y-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="m3-tonal-card p-3.5">
                <div className="font-mono-tech text-[10px] uppercase text-[var(--md-sys-color-on-surface-variant)]">
                  COMPOUND TOTAL
                </div>
                <div className="font-dot text-2xl font-bold text-[var(--nothing-red)]">
                  {formatINR(interestResult.compoundFinal)}
                </div>
              </div>
              <div className="m3-tonal-card p-3.5">
                <div className="font-mono-tech text-[10px] uppercase text-[var(--md-sys-color-on-surface-variant)]">
                  SIMPLE TOTAL
                </div>
                <div className="font-dot text-2xl font-bold">
                  {formatINR(interestResult.simpleFinal)}
                </div>
              </div>
              <div className="m3-tonal-card p-3.5">
                <div className="font-mono-tech text-[10px] uppercase text-[var(--md-sys-color-on-surface-variant)]">
                  COMPOUND BONUS
                </div>
                <div className="font-dot text-2xl font-bold text-[var(--safe-color)]">
                  +{formatINR(interestResult.difference)}
                </div>
              </div>
            </div>

            {principal > 0 ? (
              <p className="rounded-2xl bg-[var(--md-sys-color-surface-container)] px-4 py-3 text-sm font-medium">
                In <strong>{years} years</strong>, <strong>{formatINR(principal)}</strong> grows to{' '}
                <strong>{formatINR(interestResult.compoundFinal)}</strong> with compound interest —{' '}
                <strong>{formatINR(interestResult.difference)}</strong> more than simple interest (
                {formatINR(interestResult.simpleFinal)}).
              </p>
            ) : (
              <p className="rounded-2xl bg-[var(--md-sys-color-surface-container)] px-4 py-3 text-sm text-[var(--md-sys-color-on-surface-variant)]">
                Enter a principal amount and rate on the left to plot simple vs. compound growth.
              </p>
            )}

            {/* Upgraded Interactive Growth Chart */}
            <div className="rounded-2xl border border-dotted border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-3.5 space-y-2.5">
              {/* Legend & Live Hover Readout */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-3 font-mono-tech text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <span className="h-2.5 w-2.5 rounded-full bg-[var(--nothing-red)]" />
                    Compound
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[var(--md-sys-color-on-surface-variant)]">
                    <span className="w-3 border-t-2 border-dashed border-[var(--md-sys-color-on-surface)]" />
                    Simple
                  </span>
                  {principal > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-[var(--md-sys-color-on-surface-variant)]">
                      <span className="w-3 border-t border-dotted border-[var(--md-sys-color-outline)]" />
                      Principal
                    </span>
                  )}
                </div>

                {principal > 0 && (
                  <div className="font-mono-tech text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                    {activePoint ? (
                      <span>
                        <strong className="text-[var(--md-sys-color-on-surface)]">
                          Y{activePoint.year}
                        </strong>
                        {' · '}
                        <span className="text-[var(--nothing-red)] font-bold">
                          {formatINR(activePoint.compoundAmount)}
                        </span>
                        {' vs '}
                        <span>{formatINR(activePoint.simpleAmount)}</span>
                        {activePoint.compoundAmount > activePoint.simpleAmount && (
                          <span className="text-[var(--safe-color)] font-bold">
                            {' '}
                            (+{formatINR(activePoint.compoundAmount - activePoint.simpleAmount)})
                          </span>
                        )}
                      </span>
                    ) : (
                      <span>Hover or tap a year to inspect</span>
                    )}
                  </div>
                )}
              </div>

              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full overflow-visible"
                role="img"
                aria-label="Simple vs Compound interest line chart"
                onMouseLeave={() => setHoveredYearIdx(null)}
              >
                <defs>
                  <linearGradient id="compoundAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--nothing-red)" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="var(--nothing-red)" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Y-axis gridlines & ₹ labels */}
                {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                  const y = padTop + plotH * (1 - f);
                  const val = maxChartVal * f;
                  return (
                    <g key={f}>
                      <line
                        x1={padLeft}
                        y1={y}
                        x2={chartW - padRight}
                        y2={y}
                        stroke="var(--md-sys-color-outline-variant)"
                        strokeDasharray={f === 0 ? undefined : '3 4'}
                        strokeOpacity={f === 0 ? 0.8 : 0.65}
                      />
                      <text
                        x={padLeft - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        fontSize="10"
                        className="font-mono-tech fill-[var(--md-sys-color-on-surface-variant)]"
                      >
                        {principal > 0 ? formatCompactINR(val) : '₹0'}
                      </text>
                    </g>
                  );
                })}

                {/* X-axis Year labels */}
                {interestResult.yearlyPoints.map((p, idx) => {
                  const isEdge = idx === 0 || idx === interestResult.yearlyPoints.length - 1;
                  if (!isEdge && idx % xLabelStep !== 0) return null;
                  const { x } = getCoord(idx, 0);
                  return (
                    <text
                      key={p.year}
                      x={x}
                      y={chartH - 8}
                      textAnchor="middle"
                      fontSize="10"
                      className="font-mono-tech fill-[var(--md-sys-color-on-surface-variant)]"
                    >
                      Y{p.year}
                    </text>
                  );
                })}

                {principal > 0 && (
                  <>
                    {/* Principal baseline */}
                    <line
                      x1={padLeft}
                      y1={getCoord(0, principal).y}
                      x2={chartW - padRight}
                      y2={getCoord(0, principal).y}
                      stroke="var(--md-sys-color-outline)"
                      strokeWidth="1.25"
                      strokeDasharray="2 3"
                    />

                    {/* Compound area fill */}
                    <path d={compoundAreaPath} fill="url(#compoundAreaGrad)" />

                    {/* Simple & Compound curves */}
                    <polyline
                      fill="none"
                      stroke="var(--md-sys-color-on-surface)"
                      strokeWidth="2.25"
                      strokeDasharray="5 4"
                      points={simplePath}
                    />
                    <polyline
                      fill="none"
                      stroke="var(--nothing-red)"
                      strokeWidth="3.25"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={compoundPath}
                    />

                    {/* Active crosshair */}
                    {activeIdx !== null && activePoint && (
                      <line
                        x1={getCoord(activeIdx, activePoint.compoundAmount).x}
                        y1={padTop}
                        x2={getCoord(activeIdx, activePoint.compoundAmount).x}
                        y2={padTop + plotH}
                        stroke="var(--md-sys-color-on-surface-variant)"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                    )}

                    {/* Year dots + invisible hit targets */}
                    {interestResult.yearlyPoints.map((p, idx) => {
                      const cPos = getCoord(idx, p.compoundAmount);
                      const sPos = getCoord(idx, p.simpleAmount);
                      const isHovered = activeIdx === idx;
                      const colWidth = plotW / Math.max(1, interestResult.yearlyPoints.length);
                      return (
                        <g key={p.year}>
                          <circle
                            cx={sPos.x}
                            cy={sPos.y}
                            r={isHovered ? 4.5 : 2.5}
                            fill="var(--md-sys-color-on-surface)"
                          />
                          <circle
                            cx={cPos.x}
                            cy={cPos.y}
                            r={isHovered ? 6 : 3.5}
                            fill="var(--nothing-red)"
                            stroke="var(--md-sys-color-surface)"
                            strokeWidth="1.5"
                          />
                          <rect
                            x={cPos.x - colWidth / 2}
                            y={padTop}
                            width={colWidth}
                            height={plotH + 10}
                            fill="transparent"
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredYearIdx(idx)}
                            onClick={() => setHoveredYearIdx(idx)}
                          />
                        </g>
                      );
                    })}
                  </>
                )}
              </svg>
            </div>

            {interestAiError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-[var(--warn-color)] bg-[var(--warn-container)] p-3.5 text-xs text-[var(--on-warn-container)]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{interestAiError}</span>
              </div>
            )}

            {interestAi && (
              <div className="rounded-2xl border border-[var(--nothing-red)] bg-[var(--nothing-red-container)] p-4 text-sm text-[var(--on-nothing-red-container)] space-y-2">
                <div className="font-mono-tech text-xs font-bold uppercase tracking-wider">
                  GEMINI AI EXPLANATION
                </div>
                <p className="font-medium">{interestAi.summary}</p>
                {interestAi.observations.length > 0 && (
                  <ul className="list-disc pl-4 text-xs space-y-1">
                    {interestAi.observations.map((obs, i) => (
                      <li key={i}>{obs}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TOOL 2: EMI CALCULATOR */}
      {activeTool === 'emi' && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
          <section className="m3-card p-6 space-y-5">
            <h2 className="font-dot text-xl font-bold">EMI CALCULATOR</h2>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-sm font-semibold">
                <span>Loan Amount (₹)</span>
                <span className="font-mono-tech font-bold">{formatINR(loanAmount)}</span>
              </div>
              <input
                type="number"
                min={0}
                step={1000}
                value={loanAmount || ''}
                placeholder="Enter loan amount (e.g. 50000)"
                onChange={(e) => {
                  setLoanAmount(Math.max(0, Number(e.target.value) || 0));
                  setEmiAi(null);
                }}
                className="w-full rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-4 py-2.5 text-sm font-mono-tech"
              />
            </label>

            <div className="space-y-1.5">
              <div className="flex justify-between text-sm font-semibold">
                <label htmlFor="emi-rate">Annual Interest Rate (%)</label>
                <span className="font-mono-tech font-bold">{loanRate}% p.a.</span>
              </div>
              <input
                id="emi-rate"
                type="range"
                min={0}
                max={36}
                step={0.5}
                value={loanRate}
                onChange={(e) => {
                  setLoanRate(Number(e.target.value));
                  setEmiAi(null);
                }}
                className="fincap-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-sm font-semibold">
                <label htmlFor="emi-tenure">Tenure</label>
                <span className="font-mono-tech font-bold">{tenureMonths} months</span>
              </div>
              <input
                id="emi-tenure"
                type="range"
                min={3}
                max={60}
                step={3}
                value={tenureMonths}
                onChange={(e) => {
                  setTenureMonths(Number(e.target.value));
                  setEmiAi(null);
                }}
                className="fincap-slider"
              />
            </div>

            <button
              type="button"
              disabled={loanAmount <= 0 || emiAiLoading}
              onClick={explainEmi}
              className="m3-btn m3-btn-red w-full"
            >
              {emiAiLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              {emiAiLoading ? 'Asking Gemini...' : 'Explain my result with AI'}
            </button>
          </section>

          <section className="m3-card p-6 space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="m3-tonal-card p-4">
                <div className="font-mono-tech text-[10px] uppercase text-[var(--md-sys-color-on-surface-variant)]">
                  MONTHLY EMI
                </div>
                <div className="font-dot text-2xl font-bold text-[var(--nothing-red)]">
                  {formatINR(emiResult.monthlyEmi)}
                </div>
              </div>
              <div className="m3-tonal-card p-4">
                <div className="font-mono-tech text-[10px] uppercase text-[var(--md-sys-color-on-surface-variant)]">
                  TOTAL INTEREST
                </div>
                <div className="font-dot text-2xl font-bold">
                  {formatINR(emiResult.totalInterest)}
                </div>
              </div>
              <div className="m3-tonal-card p-4">
                <div className="font-mono-tech text-[10px] uppercase text-[var(--md-sys-color-on-surface-variant)]">
                  TOTAL PAYABLE
                </div>
                <div className="font-dot text-2xl font-bold">
                  {formatINR(emiResult.totalPayment)}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex justify-between font-mono-tech text-xs">
                <span>PRINCIPAL ({emiResult.principalPercent}%)</span>
                <span className="text-[var(--nothing-red)] font-bold">
                  INTEREST ({emiResult.interestPercent}%)
                </span>
              </div>
              <div className="flex h-6 w-full overflow-hidden rounded-full bg-[var(--md-sys-color-surface-high)]">
                <div
                  className="h-full bg-[var(--md-sys-color-on-surface)] transition-all"
                  style={{ width: `${emiResult.principalPercent}%` }}
                />
                <div
                  className="h-full bg-[var(--nothing-red)] transition-all"
                  style={{ width: `${emiResult.interestPercent}%` }}
                />
              </div>
            </div>

            {emiAiError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-[var(--warn-color)] bg-[var(--warn-container)] p-3.5 text-xs text-[var(--on-warn-container)]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{emiAiError}</span>
              </div>
            )}

            {emiAi && (
              <div className="rounded-2xl border border-[var(--nothing-red)] bg-[var(--nothing-red-container)] p-4 text-sm text-[var(--on-nothing-red-container)] space-y-2">
                <div className="font-mono-tech text-xs font-bold uppercase tracking-wider">
                  GEMINI AI EXPLANATION
                </div>
                <p className="font-medium">{emiAi.summary}</p>
                {emiAi.observations.length > 0 && (
                  <ul className="list-disc pl-4 text-xs space-y-1">
                    {emiAi.observations.map((obs, i) => (
                      <li key={i}>{obs}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TOOL 3: 50/30/20 BUDGET PLANNER */}
      {activeTool === 'budget' && (
        <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
          <section className="m3-card p-6 space-y-5">
            <h2 className="font-dot text-xl font-bold">50 / 30 / 20 BUDGET PLANNER</h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-semibold">
                <span className="font-mono-tech uppercase text-[var(--md-sys-color-on-surface-variant)]">
                  Budget Name
                </span>
                <input
                  type="text"
                  value={budgetLabel}
                  placeholder="e.g. Monthly Plan"
                  onChange={(e) => setBudgetLabel(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-3.5 py-2.5 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs font-semibold">
                <span className="font-mono-tech uppercase text-[var(--md-sys-color-on-surface-variant)]">
                  Monthly Income (₹)
                </span>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={income || ''}
                  placeholder="Enter income"
                  onChange={(e) => {
                    setIncome(Math.max(0, Number(e.target.value) || 0));
                    setBudgetAi(null);
                  }}
                  className="w-full rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-3.5 py-2.5 text-sm font-mono-tech font-bold"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { key: 'rent', label: 'Rent / Housing (Need)' },
                { key: 'food', label: 'Food & Groceries (Need)' },
                { key: 'transport', label: 'Transport (Need)' },
                { key: 'subscriptions', label: 'Recharge & Subs (Want)' },
                { key: 'fun', label: 'Fun & Outings (Want)' },
                { key: 'savings', label: 'Monthly Savings' },
              ].map((field) => (
                <label
                  key={field.key}
                  className="rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-3 space-y-1.5 text-xs"
                >
                  <span className="font-semibold block">{field.label}</span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={categories[field.key] || ''}
                    placeholder="0"
                    onChange={(e) => {
                      setCategories((prev) => ({
                        ...prev,
                        [field.key]: Math.max(0, Number(e.target.value) || 0),
                      }));
                      setBudgetAi(null);
                    }}
                    className="w-full rounded-xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-low)] px-3 py-1.5 text-sm font-mono-tech font-bold"
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={income <= 0}
                onClick={handleSaveCurrentBudget}
                className="m3-btn m3-btn-primary flex-1"
              >
                {budgetSavedNotice ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Saved to Dashboard!
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" aria-hidden="true" />
                    Save Budget
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={income <= 0 || budgetAiLoading}
                onClick={explainBudget}
                className="m3-btn m3-btn-red flex-1"
              >
                {budgetAiLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                {budgetAiLoading ? 'Analysing...' : 'Get AI Observations'}
              </button>
            </div>
          </section>

          <section className="m3-card p-6 space-y-5">
            <h2 className="font-dot text-xl font-bold">50 / 30 / 20 COMPARISON</h2>

            <div className="space-y-3">
              {[
                {
                  label: 'Needs (Rent, Food, Travel)',
                  actual: budgetAnalysis.needsPct,
                  target: 50,
                  amount: budgetAnalysis.needs,
                  color: 'var(--trust-blue)',
                },
                {
                  label: 'Wants (Subs, Fun)',
                  actual: budgetAnalysis.wantsPct,
                  target: 30,
                  amount: budgetAnalysis.wants,
                  color: 'var(--warn-color)',
                },
                {
                  label: 'Savings',
                  actual: budgetAnalysis.savingsPct,
                  target: 20,
                  amount: budgetAnalysis.savings,
                  color: 'var(--safe-color)',
                },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{row.label}</span>
                    <span className="font-mono-tech">
                      {formatINR(row.amount)} ({row.actual}% vs {row.target}% guide)
                    </span>
                  </div>
                  <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-[var(--md-sys-color-surface-high)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, row.actual)}%`,
                        backgroundColor: row.color,
                      }}
                    />
                    <div
                      title={`Target: ${row.target}%`}
                      className="absolute top-0 bottom-0 w-0.5 bg-[var(--md-sys-color-on-surface)] opacity-60"
                      style={{ left: `${row.target}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="m3-tonal-card p-4 flex items-center justify-between text-sm">
              <span>Unallocated / Buffer left:</span>
              <strong
                className={`font-mono-tech ${
                  budgetAnalysis.remaining < 0
                    ? 'text-[var(--danger-color)]'
                    : 'text-[var(--safe-color)]'
                }`}
              >
                {formatINR(budgetAnalysis.remaining)}
              </strong>
            </div>

            {budgetAiError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-[var(--warn-color)] bg-[var(--warn-container)] p-3.5 text-xs text-[var(--on-warn-container)]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{budgetAiError}</span>
              </div>
            )}

            {budgetAi ? (
              <div className="space-y-2 rounded-2xl border border-[var(--nothing-red)] bg-[var(--nothing-red-container)] p-4 text-sm text-[var(--on-nothing-red-container)]">
                <div className="font-mono-tech text-xs font-bold uppercase tracking-wider">
                  GEMINI AI BUDGET OBSERVATIONS
                </div>
                <p className="font-medium">{budgetAi.summary}</p>
                <ul className="space-y-1 text-xs">
                  {budgetAi.observations.map((obs, idx) => (
                    <li key={idx}>→ {obs}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                Enter your monthly income and expenses, then click &ldquo;Get AI Observations&rdquo;
                for tailored feedback from Gemini.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
