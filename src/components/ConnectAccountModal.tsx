import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Landmark,
  Loader2,
  Lock,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { formatINR } from '../utils/calculators';
import {
  ConnectedAccount,
  createConnection,
  fetchProviderAccounts,
  ProviderInfo,
} from '../utils/connectedAppsClient';
import { AccessibleDialog } from './NothingPrimitives';

type WizardStep = 1 | 2 | 3 | 4 | 5 | 6;

export const ConnectAccountModal: React.FC<{
  open: boolean;
  mode: 'demo' | 'real';
  providers: ProviderInfo[];
  onClose: () => void;
  onSuccess: () => void;
}> = ({ open, mode, providers, onClose, onSuccess }) => {
  const [step, setStep] = useState<WizardStep>(1);
  const [search, setSearch] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<ProviderInfo | null>(null);
  const [eligibleAccounts, setEligibleAccounts] = useState<
    Array<{
      externalAccountId: string;
      institutionName: string;
      accountType: string;
      maskedNumber: string;
      balance: number;
    }>
  >([]);
  const [selectedAccIds, setSelectedAccIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    accounts: ConnectedAccount[];
    importedCount: number;
    duplicateCount: number;
    lastSyncedAt: string;
  } | null>(null);

  useEffect(() => {
    if (open) {
      setStep(1);
      setSearch('');
      setSelectedProvider(null);
      setEligibleAccounts([]);
      setSelectedAccIds([]);
      setError(null);
      setResult(null);
    }
  }, [open]);

  const filteredProviders = providers.filter((p) =>
    `${p.name} ${p.connectionMethod} ${p.supportedApps.join(' ')}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );

  const handleAuthorizeAndLoadAccounts = async () => {
    if (!selectedProvider) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProviderAccounts(selectedProvider.id);
      setEligibleAccounts(data.accounts);
      setSelectedAccIds(data.accounts.map((a) => a.externalAccountId));
      setStep(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch eligible accounts.');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!selectedProvider || selectedAccIds.length === 0) return;
    setStep(5);
    setLoading(true);
    setError(null);
    try {
      const res = await createConnection(selectedProvider.id, selectedAccIds);
      setResult({
        accounts: res.accounts,
        importedCount: res.importedCount,
        duplicateCount: res.duplicateCount,
        lastSyncedAt: res.connection.lastSyncedAt,
      });
      setStep(6);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
      setStep(4);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      title={`ADD CONNECTION // STEP 0${step} OF 06`}
      titleId="connect-account-title"
    >
      <div className="space-y-5">
        {mode === 'demo' && (
          <div className="rounded-2xl border border-[var(--warn-color)] bg-[var(--warn-container)] px-3.5 py-2 text-xs font-semibold text-[var(--on-warn-container)]">
            DEMO MODE: Uses fictional sample accounts &amp; transactions. No real bank credentials are collected.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-[var(--danger-color)] bg-[var(--danger-container)] p-3 text-xs text-[var(--on-danger-container)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: SELECT PROVIDER */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold">Select Bank or Account Aggregator</h3>
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                Connect via authorized Account Aggregator (AA) to unify UPI apps (Google Pay, PhonePe, Paytm, BHIM) in one place.
              </p>
            </div>

            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--md-sys-color-on-surface-variant)]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bank or payment channel..."
                className="w-full rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] py-2 pl-10 pr-4 text-sm"
              />
            </div>

            <div className="grid gap-2.5 max-h-64 overflow-y-auto pr-1">
              {filteredProviders.map((prov) => {
                const active = selectedProvider?.id === prov.id;
                return (
                  <button
                    key={prov.id}
                    type="button"
                    onClick={() => setSelectedProvider(prov)}
                    className={`m3-card flex items-center justify-between gap-3 p-3.5 text-left cursor-pointer ${
                      active
                        ? '!border-[var(--nothing-red)] !bg-[var(--nothing-red-container)] text-[var(--on-nothing-red-container)]'
                        : 'hover:bg-[var(--md-sys-color-surface-container)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white font-mono-tech text-xs font-bold"
                        style={{ backgroundColor: prov.color }}
                      >
                        {prov.shortCode}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">{prov.name}</div>
                        <div className="text-[11px] opacity-80 truncate">
                          {prov.connectionMethod} · {prov.supportedApps.join(', ')}
                        </div>
                      </div>
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={!selectedProvider}
                onClick={() => setStep(2)}
                className="m3-btn m3-btn-primary"
              >
                Continue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: EXPLAIN PERMISSIONS */}
        {step === 2 && selectedProvider && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[var(--safe-color)]" aria-hidden="true" />
              <h3 className="text-base font-bold">Review Read-Only Consent Permissions</h3>
            </div>

            <div className="m3-tonal-card p-4 space-y-2.5 text-xs leading-relaxed">
              <div>
                <strong>What will be accessed:</strong> Masked account summary, balances, and recent transaction history (UPI, IMPS, NEFT, card spends).
              </div>
              <div>
                <strong>Why FINCAP needs it:</strong> To categorize expenses, detect internal transfers, and show unified cash flow across apps.
              </div>
              <div>
                <strong>Duration &amp; Revocation:</strong> Consent is valid for 90 days (read-only). You can pause, revoke consent, or delete all data anytime from Connected Apps.
              </div>
            </div>

            <div className="flex justify-between">
              <button type="button" onClick={() => setStep(1)} className="m3-btn m3-btn-tonal">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
              <button type="button" onClick={() => setStep(3)} className="m3-btn m3-btn-primary">
                Accept &amp; Proceed
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: AUTHORIZE */}
        {step === 3 && selectedProvider && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-[var(--trust-blue)]" aria-hidden="true" />
              <h3 className="text-base font-bold">Authorize via {selectedProvider.connectionMethod}</h3>
            </div>

            <div className="rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] p-4 text-xs space-y-2">
              <p className="font-semibold">
                Security Guarantee: FINCAP never asks for your OTP, UPI PIN, ATM PIN, or banking password.
              </p>
              <p className="text-[var(--md-sys-color-on-surface-variant)]">
                {mode === 'demo'
                  ? 'In Demo Mode, clicking Authorize simulates an approved Account Aggregator consent session using fictional sample data.'
                  : 'You will be redirected to the licensed Account Aggregator handle to approve consent.'}
              </p>
            </div>

            <div className="flex justify-between">
              <button type="button" onClick={() => setStep(2)} className="m3-btn m3-btn-tonal">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleAuthorizeAndLoadAccounts()}
                className="m3-btn m3-btn-red"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                {mode === 'demo' ? 'Authorize Demo Consent' : 'Authorize with Provider'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: SELECT ACCOUNTS */}
        {step === 4 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold">Select Eligible Accounts to Import</h3>
            <div className="space-y-2">
              {eligibleAccounts.map((acc) => {
                const checked = selectedAccIds.includes(acc.externalAccountId);
                return (
                  <label
                    key={acc.externalAccountId}
                    className={`m3-card flex items-center justify-between gap-3 p-3.5 cursor-pointer ${
                      checked ? '!border-[var(--nothing-red)]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedAccIds((prev) => [...prev, acc.externalAccountId]);
                          } else {
                            setSelectedAccIds((prev) =>
                              prev.filter((id) => id !== acc.externalAccountId),
                            );
                          }
                        }}
                        className="h-4 w-4 accent-[var(--nothing-red)]"
                      />
                      <div>
                        <div className="text-sm font-bold">
                          {acc.institutionName} · {acc.accountType}
                        </div>
                        <div className="font-mono-tech text-xs text-[var(--md-sys-color-on-surface-variant)]">
                          {acc.maskedNumber}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-tech text-xs font-bold">
                      {formatINR(acc.balance)}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="flex justify-between">
              <button type="button" onClick={() => setStep(3)} className="m3-btn m3-btn-tonal">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
              <button
                type="button"
                disabled={selectedAccIds.length === 0 || loading}
                onClick={() => void handleImport()}
                className="m3-btn m3-btn-primary"
              >
                Import Selected ({selectedAccIds.length})
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: IMPORTING */}
        {step === 5 && (
          <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--nothing-red)]" aria-hidden="true" />
            <div className="font-mono-tech text-xs uppercase tracking-widest">
              IMPORTING &amp; CLASSIFYING TRANSACTIONS...
            </div>
            <p className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
              Detecting duplicates, matching internal transfers, and categorizing spends.
            </p>
          </div>
        )}

        {/* STEP 6: SUCCESS */}
        {step === 6 && result && selectedProvider && (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-[var(--safe-container)] text-[var(--on-safe-container)]">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>

            <div>
              <h3 className="font-dot text-2xl font-bold">CONNECTION READY</h3>
              <p className="text-xs text-[var(--md-sys-color-on-surface-variant)] mt-1">
                {selectedProvider.name} ({mode === 'demo' ? 'DEMO DATA' : 'LIVE'})
              </p>
            </div>

            <div className="m3-tonal-card p-4 text-left text-xs space-y-1.5">
              <div className="flex justify-between">
                <span>Accounts Linked:</span>
                <strong className="font-mono-tech">
                  {result.accounts.map((a) => a.maskedNumber).join(', ')}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Transactions Imported:</span>
                <strong className="font-mono-tech">{result.importedCount}</strong>
              </div>
              <div className="flex justify-between">
                <span>Duplicates Skipped:</span>
                <strong className="font-mono-tech">{result.duplicateCount}</strong>
              </div>
              <div className="flex justify-between">
                <span>Last Sync:</span>
                <strong className="font-mono-tech">
                  {new Date(result.lastSyncedAt).toLocaleTimeString()}
                </strong>
              </div>
            </div>

            <button type="button" onClick={onClose} className="m3-btn m3-btn-primary w-full">
              <Landmark className="h-4 w-4" aria-hidden="true" />
              Go to Connected Apps Dashboard
            </button>
          </div>
        )}
      </div>
    </AccessibleDialog>
  );
};
