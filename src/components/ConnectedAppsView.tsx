import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  Landmark,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unplug,
  WalletCards,
} from 'lucide-react';
import { formatINR } from '../utils/calculators';
import {
  autoPollConnections,
  ConnectedOverviewResponse,
  createConnection,
  createSavingsGoal,
  DatePeriod,
  deleteAllConnectedData,
  deleteBudgetLimit,
  deleteSavingsGoal,
  disconnectConnection,
  fetchConnectedOverview,
  fetchConnectedTransactions,
  fetchProviders,
  ProviderInfo,
  refreshConnectionConsent,
  removeLinkedAccount,
  requestAiConnectedInsights,
  revokeConnectionConsent,
  saveBudgetLimit,
  simulateLiveTransaction,
  syncConnection,
  toggleAccountDashboardInclusion,
  toggleConnectionAutoSync,
  TransactionsResponse,
  updateSavingsGoal,
  updateTransactionCategory,
} from '../utils/connectedAppsClient';
import { ConnectAccountModal } from './ConnectAccountModal';
import { AccessibleDialog } from './NothingPrimitives';

const DONUT_COLORS = [
  'var(--nothing-red)',
  'var(--trust-blue)',
  'var(--safe-color)',
  'var(--warn-color)',
  '#8b5cf6',
  '#ec4899',
];

export const ConnectedAppsView: React.FC<{ aiConfigured: boolean }> = ({ aiConfigured }) => {
  const [period, setPeriod] = useState<DatePeriod>('this_month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const [overview, setOverview] = useState<ConnectedOverviewResponse | null>(null);
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [txData, setTxData] = useState<TransactionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Transaction filters & pagination
  const [txFilter, setTxFilter] = useState('all');
  const [txCategory, setTxCategory] = useState('all');
  const [txAccountId, setTxAccountId] = useState('all');
  const [txChannel, setTxChannel] = useState('all');
  const [txPaymentApp, setTxPaymentApp] = useState('all');
  const [txSearch, setTxSearch] = useState('');
  const [txPage, setTxPage] = useState(1);

  // Modals & action states
  const [connectOpen, setConnectOpen] = useState(false);
  const [disconnectTarget, setDisconnectTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteAllConfirm, setDeleteAllConfirm] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // Budget & Goal forms
  const [budgetCat, setBudgetCat] = useState('Food and Dining');
  const [budgetLimitInput, setBudgetLimitInput] = useState('5000');
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalSaved, setGoalSaved] = useState('');

  // Consented AI Insights
  const [aiConsent, setAiConsent] = useState(false);
  const [aiInsights, setAiInsights] = useState<{
    summary: string;
    observations: string[];
    suggestions: string[];
    periodLabel: string;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, prov, txs] = await Promise.all([
        fetchConnectedOverview(period, customStart, customEnd),
        fetchProviders(),
        fetchConnectedTransactions({
          period,
          start: customStart,
          end: customEnd,
          filter: txFilter,
          category: txCategory,
          accountId: txAccountId,
          channel: txChannel,
          paymentApp: txPaymentApp,
          search: txSearch,
          page: txPage,
          pageSize: 8,
        }),
      ]);
      setOverview(ov);
      setProviders(prov.providers);
      setTxData(txs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Connected Apps.');
    } finally {
      setLoading(false);
    }
  }, [period, customStart, customEnd, txFilter, txCategory, txAccountId, txChannel, txPaymentApp, txSearch, txPage]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Automatic background polling whenever Auto-Sync connections are active
  useEffect(() => {
    const hasAutoSync = overview?.connections?.some(
      (c) => c.status === 'connected' && c.autoSync !== false,
    );
    if (!hasAutoSync) return;

    const timer = setInterval(async () => {
      try {
        const res = await autoPollConnections();
        if (res.addedCount > 0) {
          showToast(`Auto-Sync fetched ${res.addedCount} new transaction(s).`);
          await loadAll();
        }
      } catch {
        // silent background poll
      }
    }, 20_000);

    return () => clearInterval(timer);
  }, [overview?.connections, loadAll]);

  const handleQuickDemoSetup = async () => {
    setLoading(true);
    try {
      await createConnection('demo_aa_hdfc', ['hdfc-sav-4821', 'hdfc-cc-9014']);
      await createConnection('demo_aa_sbi', ['sbi-sav-7319']);
      await createConnection('demo_upi_gpay', ['gpay-upi-4821']);
      showToast('Connected Demo HDFC, SBI & Google Pay with Auto-Sync enabled.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo setup failed.');
      setLoading(false);
    }
  };

  const handleSync = async (connId: string) => {
    setSyncingId(connId);
    try {
      const res = await syncConnection(connId);
      showToast(`Synced: +${res.addedCount} new, ${res.duplicateCount} duplicates skipped.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSyncingId(null);
    }
  };

  const handleDisconnect = async () => {
    if (!disconnectTarget) return;
    try {
      await disconnectConnection(disconnectTarget.id);
      showToast(`Disconnected ${disconnectTarget.name}.`);
      setDisconnectTarget(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Disconnect failed.');
    }
  };

  const handleGenerateAiInsights = async () => {
    if (!aiConsent) return;
    setAiLoading(true);
    try {
      const res = await requestAiConnectedInsights(period, customStart, customEnd);
      setAiInsights(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI Insights request failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const summary = overview?.summary;
  const prev = overview?.previousMonthSummary;
  const lastSyncStr =
    overview?.connections?.[0]?.lastSyncedAt
      ? new Date(overview.connections[0].lastSyncedAt).toLocaleString([], {
          dateStyle: 'short',
          timeStyle: 'short',
        })
      : 'Never';

  // Donut chart geometry
  const donutTotal = summary?.categoryBreakdown.reduce((s, c) => s + c.amount, 0) || 0;
  let cumulativeAngle = 0;

  return (
    <div className="space-y-6">
      {/* SECTION A: PAGE HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[var(--md-sys-color-on-surface-variant)]">
              UNIFIED FINANCE // ACCOUNT AGGREGATOR
            </p>
            {overview?.isDemo && (
              <span className="rounded-full border border-[var(--warn-color)] bg-[var(--warn-container)] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-[var(--on-warn-container)]">
                DEMO DATA
              </span>
            )}
          </div>
          <h1 className="font-dot text-2xl font-bold sm:text-3xl">CONNECTED APPS</h1>
          <p className="text-sm text-[var(--md-sys-color-on-surface-variant)]">
            Your money. All in one place — track Google Pay, PhonePe, Paytm, BHIM &amp; bank activity together.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="m3-tonal-card px-3.5 py-2 text-xs font-mono-tech">
            <span>{overview?.accounts.length ?? 0} ACCOUNTS</span>
            <span className="mx-2 opacity-40">|</span>
            <span>SYNC: {lastSyncStr}</span>
          </div>
          {overview && overview.connections.length > 0 && (
            <>
              {overview.isDemo && (
                <button
                  type="button"
                  disabled={syncingId !== null}
                  onClick={async () => {
                    setSyncingId('sim');
                    try {
                      const res = await simulateLiveTransaction();
                      const sign = res.event.direction === 'credit' ? '+' : '-';
                      showToast(
                        `Live Auto-Sync: ${sign}${formatINR(res.event.amount)} (${res.event.merchant}${res.event.paymentApp ? ` via ${res.event.paymentApp}` : ''})`,
                      );
                      await loadAll();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Simulation failed.');
                    } finally {
                      setSyncingId(null);
                    }
                  }}
                  className="m3-btn m3-btn-outlined"
                >
                  <Sparkles className="h-4 w-4 text-[var(--nothing-red)]" aria-hidden="true" />
                  Simulate Live Txn
                </button>
              )}
              <button
                type="button"
                disabled={syncingId !== null}
                onClick={async () => {
                  setSyncingId('all');
                  try {
                    let totalAdded = 0;
                    for (const c of overview.connections) {
                      if (c.status === 'connected') {
                        const res = await syncConnection(c.id);
                        totalAdded += res.addedCount;
                      }
                    }
                    showToast(`Synced all active connections (+${totalAdded} new).`);
                    await loadAll();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Sync all failed.');
                  } finally {
                    setSyncingId(null);
                  }
                }}
                className="m3-btn m3-btn-tonal"
              >
                <RefreshCw
                  className={`h-4 w-4 ${syncingId === 'all' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                Sync All
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setConnectOpen(true)}
            className="m3-btn m3-btn-red"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Connection
          </button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-[var(--safe-color)] bg-[var(--safe-container)] px-4 py-3 text-sm font-medium text-[var(--on-safe-container)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-[var(--danger-color)] bg-[var(--danger-container)] p-3.5 text-sm text-[var(--on-danger-container)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* DATE FILTER BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['this_week', 'This week'],
              ['this_month', 'This month'],
              ['last_month', 'Last month'],
              ['last_3_months', 'Last 3 months'],
              ['custom', 'Custom'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setPeriod(id);
                setTxPage(1);
              }}
              className={`m3-btn !min-h-[34px] !px-3.5 !py-1 text-xs ${
                period === id ? 'm3-btn-primary' : 'm3-btn-tonal'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {period === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-2.5 py-1.5"
              aria-label="Start date"
            />
            <span>to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-2.5 py-1.5"
              aria-label="End date"
            />
          </div>
        )}
      </div>

      {/* LOADING SKELETON */}
      {loading && !overview ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="m3-card h-28 animate-pulse bg-[var(--md-sys-color-surface-container)]" />
          ))}
        </div>
      ) : (
        <>
          {/* SECTION B: 4 FINANCIAL OVERVIEW CARDS */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="m3-card p-5 space-y-1.5">
              <div className="flex items-center justify-between font-mono-tech text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                <span>TOTAL RECEIVED</span>
                <ArrowDownLeft className="h-4 w-4 text-[var(--safe-color)]" aria-hidden="true" />
              </div>
              <div className="font-dot text-2xl font-bold text-[var(--safe-color)]">
                {formatINR(summary?.totalReceived ?? 0)}
              </div>
              <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                Prev month: {formatINR(prev?.totalReceived ?? 0)}
              </p>
            </div>

            <div className="m3-card p-5 space-y-1.5">
              <div className="flex items-center justify-between font-mono-tech text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                <span>TOTAL SPENT</span>
                <ArrowUpRight className="h-4 w-4 text-[var(--nothing-red)]" aria-hidden="true" />
              </div>
              <div className="font-dot text-2xl font-bold text-[var(--nothing-red)]">
                {formatINR(summary?.totalSpent ?? 0)}
              </div>
              <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                Prev month: {formatINR(prev?.totalSpent ?? 0)}
              </p>
            </div>

            <div className="m3-card p-5 space-y-1.5">
              <div className="flex items-center justify-between font-mono-tech text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                <span>NET CASH FLOW</span>
                <ArrowLeftRight className="h-4 w-4 text-[var(--trust-blue)]" aria-hidden="true" />
              </div>
              <div className="font-dot text-2xl font-bold">
                {formatINR(summary?.netCashFlow ?? 0)}
              </div>
              <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                Excludes {formatINR(summary?.internalTransferTotal ?? 0)} own transfers
              </p>
            </div>

            <div className="m3-card p-5 space-y-1.5">
              <div className="flex items-center justify-between font-mono-tech text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                <span>SAVINGS RATE</span>
                <WalletCards className="h-4 w-4 text-[var(--safe-color)]" aria-hidden="true" />
              </div>
              <div className="font-dot text-2xl font-bold">
                {(summary?.totalReceived ?? 0) > 0 ? `${summary?.savingsRate ?? 0}%` : 'N/A'}
              </div>
              <p className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                {(summary?.totalReceived ?? 0) > 0
                  ? 'Of eligible income retained'
                  : 'No income in selected period'}
              </p>
            </div>
          </section>

          {/* SECTION C: BANKS & UPI APPS PLUGINS (ADD / REMOVE) */}
          <section className="m3-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-dot text-lg font-bold">BANKS &amp; UPI APPS PLUGINS</h2>
                <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Add or remove individual bank and UPI app plugins (Google Pay, PhonePe, Paytm, BHIM, HDFC, SBI, ICICI, Axis).
                </p>
              </div>
              <span className="font-mono-tech text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {overview?.connections.length ?? 0} / {providers.length} ACTIVE
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {providers.map((prov) => {
                const activeConn = overview?.connections.find((c) => c.providerId === prov.id);
                const isUpi = prov.id.startsWith('demo_upi_');
                return (
                  <div
                    key={prov.id}
                    className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 ${
                      activeConn
                        ? 'border-[var(--safe-color)]/60 bg-[var(--safe-container)]/25'
                        : 'border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white font-mono-tech text-[10px] font-bold"
                          style={{ backgroundColor: prov.color }}
                        >
                          {prov.shortCode}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{prov.name}</div>
                          <div className="font-mono-tech text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                            {isUpi ? 'UPI APP' : 'BANK'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono-tech text-[10px] font-bold ${
                          activeConn
                            ? 'text-[var(--safe-color)]'
                            : 'text-[var(--md-sys-color-on-surface-variant)]'
                        }`}
                      >
                        {activeConn ? '● CONNECTED' : '○ NOT ADDED'}
                      </span>

                      {activeConn ? (
                        <button
                          type="button"
                          onClick={() =>
                            setDisconnectTarget({ id: activeConn.id, name: activeConn.providerName })
                          }
                          className="m3-btn m3-btn-tonal !min-h-[28px] !px-2.5 !py-0.5 text-[11px] text-[var(--danger-color)]"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConnectOpen(true)}
                          className="m3-btn m3-btn-primary !min-h-[28px] !px-2.5 !py-0.5 text-[11px]"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          Add
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* LINKED FINANCIAL ACCOUNTS */}
          <section className="m3-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-dot text-lg font-bold">LINKED FINANCIAL ACCOUNTS</h2>
              <span className="font-mono-tech text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {overview?.connections.length ?? 0} CONNECTIONS
              </span>
            </div>

            {!overview || overview.accounts.length === 0 ? (
              <div className="m3-tonal-card p-6 text-center space-y-3">
                <Landmark className="mx-auto h-8 w-8 text-[var(--md-sys-color-on-surface-variant)]" />
                <h3 className="text-base font-bold">No Accounts Connected Yet</h3>
                <p className="mx-auto max-w-md text-xs text-[var(--md-sys-color-on-surface-variant)]">
                  Connect an account via Account Aggregator (or load our fictional Demo Accounts) to see your UPI, bank, and card activity unified in one place.
                </p>
                <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setConnectOpen(true)}
                    className="m3-btn m3-btn-red"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Connect Account
                  </button>
                  {overview?.isDemo && (
                    <button
                      type="button"
                      onClick={() => void handleQuickDemoSetup()}
                      className="m3-btn m3-btn-tonal"
                    >
                      <Sparkles className="h-4 w-4 text-[var(--nothing-red)]" aria-hidden="true" />
                      Load Demo Accounts (HDFC + SBI)
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {overview.accounts.map((acc) => {
                  const conn = overview.connections.find((c) => c.id === acc.connectionId);
                  const revoked = conn?.status === 'consent_revoked';
                  const isIncluded = acc.includeInDashboard !== false;
                  return (
                    <div
                      key={acc.id}
                      className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-opacity ${
                        isIncluded
                          ? 'border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)]'
                          : 'border-dashed border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)]/50 opacity-80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold">{acc.institutionName}</div>
                          <div className="font-mono-tech text-xs text-[var(--md-sys-color-on-surface-variant)]">
                            {acc.accountType} · {acc.maskedNumber}
                          </div>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono-tech text-[10px] font-bold ${
                            revoked
                              ? 'bg-[var(--warn-container)] text-[var(--on-warn-container)]'
                              : 'bg-[var(--safe-container)] text-[var(--on-safe-container)]'
                          }`}
                        >
                          {revoked ? 'REVOKED' : 'ACTIVE'}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between">
                        <span className="font-dot text-xl font-bold">{formatINR(acc.balance)}</span>
                        <span className="font-mono-tech text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                          SYNCED {new Date(acc.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      {/* Include in Dashboard Sliding Toggle */}
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--md-sys-color-surface-container)] px-3 py-2">
                        <span className="text-xs font-semibold text-[var(--md-sys-color-on-surface)]">
                          Include in Dashboard
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isIncluded}
                          aria-label={`Include ${acc.institutionName} (${acc.maskedNumber}) in Dashboard`}
                          onClick={async () => {
                            const next = !isIncluded;
                            // Instant optimistic switch update
                            setOverview((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    accounts: prev.accounts.map((a) =>
                                      a.id === acc.id ? { ...a, includeInDashboard: next } : a,
                                    ),
                                  }
                                : prev,
                            );
                            try {
                              await toggleAccountDashboardInclusion(acc.id, next);
                              await loadAll();
                            } catch (err) {
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : 'Unable to update dashboard inclusion.',
                              );
                              await loadAll();
                            }
                          }}
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer ${
                            isIncluded
                              ? 'bg-[var(--nothing-red)]'
                              : 'bg-zinc-400 dark:bg-zinc-600'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200 ${
                              isIncluded ? 'translate-x-5' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      </div>

                      {conn && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-dotted border-[var(--md-sys-color-outline-variant)]">
                          <button
                            type="button"
                            disabled={syncingId === conn.id || revoked}
                            onClick={() => void handleSync(conn.id)}
                            className="m3-btn m3-btn-tonal !min-h-[30px] !px-2.5 !py-1 text-[11px]"
                          >
                            <RefreshCw
                              className={`h-3 w-3 ${syncingId === conn.id ? 'animate-spin' : ''}`}
                              aria-hidden="true"
                            />
                            Sync
                          </button>

                          <button
                            type="button"
                            disabled={revoked}
                            onClick={async () => {
                              const next = conn.autoSync === false;
                              await toggleConnectionAutoSync(conn.id, next);
                              showToast(
                                `${conn.providerName} Auto-Sync ${next ? 'enabled' : 'paused'}.`,
                              );
                              await loadAll();
                            }}
                            className={`m3-btn !min-h-[30px] !px-2.5 !py-1 text-[11px] ${
                              conn.autoSync !== false && !revoked ? 'm3-btn-primary' : 'm3-btn-tonal'
                            }`}
                          >
                            {conn.autoSync !== false ? 'Auto-Sync: ON' : 'Auto-Sync: OFF'}
                          </button>

                          {revoked ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await refreshConnectionConsent(conn.id);
                                showToast('Consent refreshed.');
                                await loadAll();
                              }}
                              className="m3-btn m3-btn-outlined !min-h-[30px] !px-2.5 !py-1 text-[11px]"
                            >
                              Restore Consent
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                await revokeConnectionConsent(conn.id);
                                showToast('Consent revoked (sync paused).');
                                await loadAll();
                              }}
                              className="m3-btn m3-btn-outlined !min-h-[30px] !px-2.5 !py-1 text-[11px]"
                            >
                              Revoke Consent
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={async () => {
                              await removeLinkedAccount(acc.id);
                              showToast(`Removed ${acc.institutionName} (${acc.maskedNumber}).`);
                              await loadAll();
                            }}
                            className="m3-btn m3-btn-tonal !min-h-[30px] !px-2.5 !py-1 text-[11px] text-[var(--danger-color)]"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            Remove Account
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setDisconnectTarget({ id: conn.id, name: conn.providerName })
                            }
                            className="m3-btn m3-btn-tonal !min-h-[30px] !px-2.5 !py-1 text-[11px] text-[var(--danger-color)]"
                          >
                            <Unplug className="h-3 w-3" aria-hidden="true" />
                            Disconnect
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* SECTION D: SPENDING ANALYTICS */}
          {summary && summary.transactionCount > 0 && (
            <section className="grid gap-6 lg:grid-cols-2">
              {/* Category Donut & Top Categories */}
              <div className="m3-card p-6 space-y-4">
                <h2 className="font-dot text-lg font-bold">CATEGORY-WISE EXPENDITURE</h2>
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0" role="img" aria-label="Category spending donut chart">
                    {summary.categoryBreakdown.slice(0, 6).map((cat, idx) => {
                      const pct = donutTotal > 0 ? Math.min(0.9999, cat.amount / donutTotal) : 0;
                      const r = 50;
                      const circ = 2 * Math.PI * r;
                      const dash = pct * circ;
                      const offset = -cumulativeAngle * circ;
                      cumulativeAngle += pct;
                      return (
                        <circle
                          key={cat.category}
                          cx="70"
                          cy="70"
                          r={r}
                          fill="transparent"
                          stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                          strokeWidth="18"
                          strokeDasharray={`${dash} ${circ - dash}`}
                          strokeDashoffset={offset}
                          transform="rotate(-90 70 70)"
                        />
                      );
                    })}
                    <text
                      x="70"
                      y="67"
                      textAnchor="middle"
                      fontSize="11"
                      className="font-mono-tech fill-[var(--md-sys-color-on-surface-variant)]"
                    >
                      SPENT
                    </text>
                    <text
                      x="70"
                      y="83"
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="bold"
                      className="font-mono-tech fill-[var(--md-sys-color-on-surface)]"
                    >
                      {formatINR(summary.totalSpent)}
                    </text>
                  </svg>

                  <ul className="flex-1 w-full space-y-2 text-xs">
                    {summary.categoryBreakdown.slice(0, 6).map((cat, idx) => (
                      <li key={cat.category} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 truncate">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                          />
                          <span className="truncate font-semibold">{cat.category}</span>
                        </span>
                        <span className="font-mono-tech shrink-0">
                          {formatINR(cat.amount)} ({cat.percent}%)
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Payment App Attribution Breakdown */}
                {summary.paymentAppBreakdown.length > 0 && (
                  <div className="pt-3 border-t border-dotted border-[var(--md-sys-color-outline-variant)] space-y-2">
                    <div className="font-mono-tech text-[10px] uppercase text-[var(--md-sys-color-on-surface-variant)]">
                      IDENTIFIED PAYMENT APP ATTRIBUTION
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {summary.paymentAppBreakdown.map((item) => (
                        <span
                          key={item.app}
                          className="rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] px-3 py-1 font-mono-tech text-[11px]"
                        >
                          {item.app}: <strong>{formatINR(item.amount)}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Income vs Expenditure & Daily Spending Activity */}
              <div className="m3-card p-6 space-y-5">
                <h2 className="font-dot text-lg font-bold">INCOME VS EXPENDITURE &amp; DAILY TREND</h2>

                {/* Income vs Spent Comparison */}
                <div className="space-y-2.5">
                  {[
                    { label: 'Received', val: summary.totalReceived, color: 'var(--safe-color)' },
                    { label: 'Spent', val: summary.totalSpent, color: 'var(--nothing-red)' },
                  ].map((bar) => {
                    const maxVal = Math.max(1, summary.totalReceived, summary.totalSpent);
                    return (
                      <div key={bar.label} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span>{bar.label}</span>
                          <span className="font-mono-tech">{formatINR(bar.val)}</span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--md-sys-color-surface-high)]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.round((bar.val / maxVal) * 100)}%`,
                              backgroundColor: bar.color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Daily Spending Activity Bars */}
                <div className="space-y-2">
                  <div className="font-mono-tech text-[10px] uppercase text-[var(--md-sys-color-on-surface-variant)]">
                    DAILY SPENDING ACTIVITY (RECENT DAYS)
                  </div>
                  <div className="flex items-end gap-1.5 h-28 pt-2">
                    {summary.dailyActivity.map((d) => {
                      const maxD = Math.max(1, ...summary.dailyActivity.map((x) => x.amount));
                      const hPct = Math.max(8, Math.round((d.amount / maxD) * 100));
                      return (
                        <div key={d.date} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                          <div
                            title={`${d.date}: ${formatINR(d.amount)}`}
                            className="w-full rounded-t-lg bg-[var(--nothing-red)]/85 hover:bg-[var(--nothing-red)] transition-all"
                            style={{ height: `${hPct}%` }}
                          />
                          <span className="font-mono-tech text-[9px] text-[var(--md-sys-color-on-surface-variant)] truncate w-full text-center">
                            {d.date.slice(8)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* SECTION E: RECENT TRANSACTIONS */}
          <section className="m3-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-dot text-lg font-bold">RECENT TRANSACTIONS</h2>
              <span className="font-mono-tech text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {txData?.total ?? 0} MATCHING
              </span>
            </div>

            {/* Filters & Search */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                ['all', 'All'],
                ['received', 'Received'],
                ['spent', 'Spent'],
                ['transfers', 'Transfers'],
                ['refunds', 'Refunds'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setTxFilter(id);
                    setTxPage(1);
                  }}
                  className={`m3-btn !min-h-[32px] !px-3 !py-1 text-xs ${
                    txFilter === id ? 'm3-btn-primary' : 'm3-btn-tonal'
                  }`}
                >
                  {label}
                </button>
              ))}

              <div className="relative flex-1 min-w-[180px]">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--md-sys-color-on-surface-variant)]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={txSearch}
                  onChange={(e) => {
                    setTxSearch(e.target.value);
                    setTxPage(1);
                  }}
                  placeholder="Search merchant, description, app..."
                  className="w-full rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] py-1.5 pl-8 pr-3 text-xs"
                />
              </div>

              <select
                aria-label="Filter by category"
                value={txCategory}
                onChange={(e) => {
                  setTxCategory(e.target.value);
                  setTxPage(1);
                }}
                className="rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-3 py-1.5 text-xs"
              >
                <option value="all">All Categories</option>
                {(overview?.categories ?? []).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by account"
                value={txAccountId}
                onChange={(e) => {
                  setTxAccountId(e.target.value);
                  setTxPage(1);
                }}
                className="rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-3 py-1.5 text-xs"
              >
                <option value="all">All Accounts</option>
                {(overview?.accounts ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.institutionName} ({a.maskedNumber})
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by payment channel"
                value={txChannel}
                onChange={(e) => {
                  setTxChannel(e.target.value);
                  setTxPage(1);
                }}
                className="rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-3 py-1.5 text-xs"
              >
                <option value="all">All Channels</option>
                <option value="UPI">UPI</option>
                <option value="CARD">CARD</option>
                <option value="IMPS">IMPS</option>
                <option value="NEFT">NEFT</option>
              </select>
            </div>

            {/* Payment App Attribution Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono-tech text-[10px] uppercase text-[var(--md-sys-color-on-surface-variant)] mr-1">
                APP:
              </span>
              {['all', 'Google Pay', 'PhonePe', 'Paytm', 'BHIM'].map((appName) => (
                <button
                  key={appName}
                  type="button"
                  onClick={() => {
                    setTxPaymentApp(appName);
                    setTxPage(1);
                  }}
                  className={`rounded-full border px-2.5 py-1 font-mono-tech text-[11px] font-semibold transition-colors cursor-pointer ${
                    txPaymentApp === appName
                      ? 'border-[var(--nothing-red)] bg-[var(--nothing-red)] text-white'
                      : 'border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container)]'
                  }`}
                >
                  {appName === 'all' ? 'All Apps' : appName}
                </button>
              ))}
            </div>

            {!txData || txData.items.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--md-sys-color-on-surface-variant)]">
                No transactions match the selected filters.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-dotted border-[var(--md-sys-color-outline-variant)] font-mono-tech text-[10px] uppercase text-[var(--md-sys-color-on-surface-variant)]">
                      <th className="py-2 pr-3">Merchant / Description</th>
                      <th className="py-2 pr-3">Category</th>
                      <th className="py-2 pr-3">Source / App</th>
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dotted divide-[var(--md-sys-color-outline-variant)]">
                    {txData.items.map((tx) => {
                      const acc = overview?.accounts.find((a) => a.id === tx.accountId);
                      const isTransfer = tx.type === 'own_account_transfer';
                      const isCredit = tx.direction === 'credit' && !isTransfer;
                      const amtCls = isTransfer
                        ? 'text-[var(--md-sys-color-on-surface-variant)]'
                        : isCredit
                          ? 'text-[var(--safe-color)]'
                          : 'text-[var(--nothing-red)]';

                      return (
                        <tr key={tx.id} className="hover:bg-[var(--md-sys-color-surface-container)]/50">
                          <td className="py-2.5 pr-3">
                            <div className="font-bold text-sm">{tx.merchant}</div>
                            <div className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                              {tx.description}
                              {tx.needsReview && (
                                <span className="ml-1.5 rounded bg-[var(--warn-container)] px-1.5 py-0.5 font-mono-tech text-[9px] text-[var(--on-warn-container)]">
                                  REVIEW
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 pr-3">
                            <select
                              aria-label={`Category for ${tx.merchant}`}
                              value={tx.category}
                              onChange={async (e) => {
                                await updateTransactionCategory(tx.id, e.target.value, true);
                                showToast(`Updated "${tx.merchant}" category to ${e.target.value}.`);
                                await loadAll();
                              }}
                              className="rounded-xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-2 py-1 text-[11px]"
                            >
                              {(overview?.categories ?? []).map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 pr-3">
                            <div>{acc ? `${acc.institutionName} (${acc.maskedNumber})` : 'Bank'}</div>
                            <div className="font-mono-tech text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                              {tx.paymentChannel}
                              {tx.paymentApp ? ` · ${tx.paymentApp}` : ''}
                            </div>
                          </td>
                          <td className="py-2.5 pr-3 font-mono-tech text-[11px]">
                            {new Date(tx.date).toLocaleDateString()}
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`rounded-full px-2 py-0.5 font-mono-tech text-[10px] uppercase ${
                                tx.status === 'failed'
                                  ? 'bg-[var(--danger-container)] text-[var(--on-danger-container)]'
                                  : tx.status === 'pending'
                                    ? 'bg-[var(--warn-container)] text-[var(--on-warn-container)]'
                                    : 'bg-[var(--md-sys-color-surface-container)]'
                              }`}
                            >
                              {tx.status}
                            </span>
                          </td>
                          <td className={`py-2.5 text-right font-mono-tech font-bold text-sm ${amtCls}`}>
                            {isTransfer ? '' : isCredit ? '+' : '-'}
                            {formatINR(tx.amount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {txData && txData.totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs">
                <span className="font-mono-tech text-[var(--md-sys-color-on-surface-variant)]">
                  Page {txData.page} of {txData.totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={txData.page <= 1}
                    onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                    className="m3-btn m3-btn-tonal !min-h-[32px] !px-3 text-xs"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={txData.page >= txData.totalPages}
                    onClick={() => setTxPage((p) => p + 1)}
                    className="m3-btn m3-btn-tonal !min-h-[32px] !px-3 text-xs"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* SECTION F: BUDGETS & SAVINGS GOALS */}
          <section className="grid gap-6 lg:grid-cols-2">
            {/* Budgets */}
            <div className="m3-card p-6 space-y-4">
              <h2 className="font-dot text-lg font-bold">SPENDING BUDGETS &amp; LIMITS</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveBudgetLimit(budgetCat, Number(budgetLimitInput));
                  showToast(`Saved ${budgetCat} budget.`);
                  await loadAll();
                }}
                className="flex flex-wrap items-center gap-2"
              >
                <select
                  value={budgetCat}
                  onChange={(e) => setBudgetCat(e.target.value)}
                  className="min-w-0 flex-1 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-3 py-2 text-xs"
                >
                  <option value="ALL">Monthly Overall Limit</option>
                  {(overview?.categories ?? []).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={100}
                  value={budgetLimitInput}
                  onChange={(e) => setBudgetLimitInput(e.target.value)}
                  placeholder="Limit ₹"
                  className="w-28 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-3 py-2 text-xs font-mono-tech"
                />
                <button type="submit" className="m3-btn m3-btn-primary !min-h-[36px] !px-3.5 text-xs">
                  Set Budget
                </button>
              </form>

              <div className="space-y-3">
                {(overview?.budgets ?? []).map((b) => {
                  const warn = b.percent >= 80;
                  return (
                    <div key={b.id} className="m3-tonal-card p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold">
                          {b.category === 'ALL' ? 'Monthly Overall Spending' : b.category}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tech">
                            {formatINR(b.spent)} / {formatINR(b.limit)} ({b.percent}%)
                          </span>
                          <button
                            type="button"
                            aria-label="Delete budget"
                            onClick={async () => {
                              await deleteBudgetLimit(b.id);
                              await loadAll();
                            }}
                            className="text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--danger-color)] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--md-sys-color-surface-high)]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, b.percent)}%`,
                            backgroundColor: warn ? 'var(--nothing-red)' : 'var(--safe-color)',
                          }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                        <span>
                          {b.remaining >= 0
                            ? `Remaining: ${formatINR(b.remaining)}`
                            : `Over by: ${formatINR(Math.abs(b.remaining))}`}
                        </span>
                        {warn && (
                          <span className="inline-flex items-center gap-1 font-bold text-[var(--nothing-red)]">
                            <AlertTriangle className="h-3 w-3" />
                            Approaching / Over Limit
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Savings Goals */}
            <div className="m3-card p-6 space-y-4">
              <h2 className="font-dot text-lg font-bold">SAVINGS GOALS</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!goalTitle.trim() || !Number(goalTarget)) return;
                  await createSavingsGoal(goalTitle.trim(), Number(goalTarget), Number(goalSaved) || 0);
                  setGoalTitle('');
                  setGoalTarget('');
                  setGoalSaved('');
                  showToast('Savings goal added.');
                  await loadAll();
                }}
                className="grid grid-cols-1 gap-2 sm:grid-cols-12"
              >
                <input
                  type="text"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="Goal (e.g. Emergency Fund)"
                  className="sm:col-span-5 min-w-0 w-full rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min={100}
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(e.target.value)}
                  placeholder="Target ₹"
                  className="sm:col-span-3 min-w-0 w-full rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-3 py-2 text-xs font-mono-tech"
                />
                <input
                  type="number"
                  min={0}
                  value={goalSaved}
                  onChange={(e) => setGoalSaved(e.target.value)}
                  placeholder="Saved ₹"
                  className="sm:col-span-2 min-w-0 w-full rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-3 py-2 text-xs font-mono-tech"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 w-full m3-btn m3-btn-primary !min-h-[36px] !px-3 text-xs"
                >
                  Add
                </button>
              </form>

              <div className="space-y-3">
                {(overview?.savingsGoals ?? []).map((g) => {
                  const pct = g.targetAmount > 0 ? Math.round((g.savedAmount / g.targetAmount) * 100) : 0;
                  return (
                    <div key={g.id} className="m3-tonal-card p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold">{g.title}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tech">
                            {formatINR(g.savedAmount)} / {formatINR(g.targetAmount)} ({pct}%)
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await updateSavingsGoal(g.id, g.savedAmount + 500);
                              await loadAll();
                            }}
                            className="rounded-full border border-[var(--md-sys-color-outline-variant)] px-2 py-0.5 text-[10px] font-mono-tech hover:bg-[var(--md-sys-color-surface)] cursor-pointer"
                          >
                            +₹500
                          </button>
                          <button
                            type="button"
                            aria-label="Delete goal"
                            onClick={async () => {
                              await deleteSavingsGoal(g.id);
                              await loadAll();
                            }}
                            className="text-[var(--md-sys-color-on-surface-variant)] hover:text-[var(--danger-color)] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--md-sys-color-surface-high)]">
                        <div
                          className="h-full rounded-full bg-[var(--trust-blue)] transition-all"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SECTION G: AI INSIGHTS + AUDIT & DATA CONTROLS */}
          <section className="grid gap-6 lg:grid-cols-2">
            <div className="m3-card p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-dot text-lg font-bold">FINANCIAL INSIGHTS</h2>
                <span className="font-mono-tech text-[10px] text-[var(--md-sys-color-on-surface-variant)]">
                  {overview?.periodLabel.toUpperCase()}
                </span>
              </div>

              <ul className="space-y-2 text-xs">
                {(overview?.insights ?? []).map((ins, i) => (
                  <li key={i} className="m3-tonal-card p-3 flex items-start gap-2">
                    <span className="font-mono-tech text-[10px] uppercase px-1.5 py-0.5 rounded bg-[var(--md-sys-color-surface)] shrink-0">
                      {ins.kind}
                    </span>
                    <span className="leading-relaxed">{ins.text}</span>
                  </li>
                ))}
              </ul>

              {/* Consented Gemini AI Insights */}
              <div className="rounded-2xl border border-dotted border-[var(--md-sys-color-outline)] p-4 space-y-3">
                <label className="flex items-start gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aiConsent}
                    onChange={(e) => setAiConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--nothing-red)]"
                  />
                  <span>
                    I consent to send aggregated totals (no account numbers or PII) to Gemini AI for educational observations.
                  </span>
                </label>

                <button
                  type="button"
                  disabled={!aiConsent || !aiConfigured || aiLoading}
                  onClick={() => void handleGenerateAiInsights()}
                  className="m3-btn m3-btn-tonal !min-h-[36px] text-xs"
                >
                  {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-[var(--nothing-red)]" />}
                  Generate Gemini Insights
                </button>

                {aiInsights && (
                  <div className="rounded-2xl bg-[var(--nothing-red-container)] p-3.5 text-xs text-[var(--on-nothing-red-container)] space-y-1.5">
                    <div className="font-bold">{aiInsights.summary}</div>
                    {aiInsights.observations.map((o, i) => (
                      <div key={i}>• Observation: {o}</div>
                    ))}
                    {aiInsights.suggestions.map((s, i) => (
                      <div key={i}>→ Suggestion: {s}</div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Security Audit Log & Data Controls */}
            <div className="m3-card p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[var(--safe-color)]" aria-hidden="true" />
                  <h2 className="font-dot text-lg font-bold">SECURITY, SYNC LOG &amp; CONTROLS</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteAllConfirm(true)}
                  className="m3-btn m3-btn-tonal !min-h-[32px] !px-3 text-xs text-[var(--danger-color)]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete All Data
                </button>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {(overview?.auditLogs ?? []).length === 0 ? (
                  <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                    Security and consent actions will appear here.
                  </p>
                ) : (
                  (overview?.auditLogs ?? []).map((log) => (
                    <div key={log.id} className="m3-tonal-card p-3 text-xs flex justify-between gap-2">
                      <div>
                        <span className="font-mono-tech font-bold text-[10px]">{log.action}</span>
                        <div className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                          {log.details}
                        </div>
                      </div>
                      <span className="font-mono-tech text-[10px] shrink-0 text-[var(--md-sys-color-on-surface-variant)]">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </>
      )}

      {/* ADD CONNECTION WIZARD */}
      <ConnectAccountModal
        open={connectOpen}
        mode={overview?.mode ?? 'demo'}
        providers={providers}
        onClose={() => setConnectOpen(false)}
        onSuccess={() => void loadAll()}
      />

      {/* DISCONNECT CONFIRMATION DIALOG */}
      <AccessibleDialog
        open={Boolean(disconnectTarget)}
        onClose={() => setDisconnectTarget(null)}
        title="DISCONNECT ACCOUNT?"
        titleId="disconnect-confirm-title"
      >
        <div className="space-y-4 text-sm">
          <p>
            Disconnecting <strong>{disconnectTarget?.name}</strong> will remove its linked accounts, consent record, and imported transactions from FINCAP.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDisconnectTarget(null)} className="m3-btn m3-btn-tonal">
              Cancel
            </button>
            <button type="button" onClick={() => void handleDisconnect()} className="m3-btn m3-btn-red">
              Confirm Disconnect
            </button>
          </div>
        </div>
      </AccessibleDialog>

      {/* DELETE ALL DATA CONFIRMATION DIALOG */}
      <AccessibleDialog
        open={deleteAllConfirm}
        onClose={() => setDeleteAllConfirm(false)}
        title="DELETE ALL CONNECTED DATA?"
        titleId="delete-all-confirm-title"
      >
        <div className="space-y-4 text-sm">
          <p>
            This will permanently delete all connected accounts, consents, imported transactions, budgets, and savings goals from FINCAP.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDeleteAllConfirm(false)} className="m3-btn m3-btn-tonal">
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                await deleteAllConnectedData();
                setDeleteAllConfirm(false);
                showToast('All Connected Apps data deleted.');
                await loadAll();
              }}
              className="m3-btn m3-btn-red"
            >
              Delete Everything
            </button>
          </div>
        </div>
      </AccessibleDialog>
    </div>
  );
};
