export type DatePeriod = 'this_week' | 'this_month' | 'last_month' | 'last_3_months' | 'custom';

export interface ProviderInfo {
  id: string;
  name: string;
  shortCode: string;
  connectionMethod: string;
  supportedApps: string[];
  color: string;
}

export interface ConnectedAccount {
  id: string;
  userId: string;
  connectionId: string;
  providerId: string;
  institutionName: string;
  accountType: string;
  maskedNumber: string;
  externalAccountId: string;
  balance: number;
  currency: string;
  status: string;
  includeInDashboard?: boolean;
  lastSyncedAt: string;
}

export interface FinancialConnection {
  id: string;
  userId: string;
  providerId: string;
  providerName: string;
  shortCode: string;
  connectionMethod: string;
  status: 'connected' | 'consent_revoked';
  autoSync?: boolean;
  isDemo: boolean;
  consentId: string;
  lastSyncedAt: string;
  createdAt: string;
}

export interface ConsentRecord {
  id: string;
  connectionId: string;
  providerName: string;
  scope: string[];
  purpose: string;
  status: 'active' | 'revoked';
  grantedAt: string;
  expiresAt: string;
}

export interface ConnectedTransaction {
  id: string;
  accountId: string;
  externalRef: string;
  description: string;
  merchant: string;
  amount: number;
  currency: string;
  direction: 'credit' | 'debit';
  type:
    | 'money_sent'
    | 'money_received'
    | 'own_account_transfer'
    | 'refund'
    | 'cashback'
    | 'failed'
    | 'pending'
    | 'loan_received'
    | 'loan_repayment';
  category: string;
  needsReview: boolean;
  date: string;
  paymentChannel: string;
  paymentApp: string | null;
  status: 'completed' | 'pending' | 'failed';
  originalTxRef?: string | null;
  importSource: string;
}

export interface ConnectedOverviewResponse {
  mode: 'demo' | 'real';
  isDemo: boolean;
  periodLabel: string;
  connections: FinancialConnection[];
  accounts: ConnectedAccount[];
  consents: ConsentRecord[];
  summary: {
    totalReceived: number;
    totalSpent: number;
    netCashFlow: number;
    savingsRate: number;
    cashbackTotal: number;
    refundTotal: number;
    internalTransferTotal: number;
    pendingCount: number;
    failedCount: number;
    transactionCount: number;
    categoryBreakdown: Array<{ category: string; amount: number; percent: number }>;
    monthlyTrend: Array<{ month: string; received: number; spent: number }>;
    dailyActivity: Array<{ date: string; amount: number }>;
    paymentAppBreakdown: Array<{ app: string; amount: number }>;
  };
  previousMonthSummary: {
    totalReceived: number;
    totalSpent: number;
  };
  budgets: Array<{
    id: string;
    category: string;
    limit: number;
    spent: number;
    remaining: number;
    percent: number;
  }>;
  savingsGoals: Array<{
    id: string;
    title: string;
    targetAmount: number;
    savedAmount: number;
  }>;
  insights: Array<{ kind: 'observation' | 'suggestion'; text: string }>;
  syncJobs: Array<{
    id: string;
    connectionId: string;
    providerName: string;
    status: string;
    addedCount: number;
    duplicateCount: number;
    timestamp: string;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    targetType: string;
    details: string;
    timestamp: string;
  }>;
  categories: string[];
}

export interface TransactionsResponse {
  items: ConnectedTransaction[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
}

export function getFinCapUserId(): string {
  const key = 'fincap_user_id';
  try {
    let id = localStorage.getItem(key);
    if (!id) {
      id = `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return 'local-learner';
  }
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-fincap-user-id': getFinCapUserId(),
      ...(init?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data as T;
}

export function fetchProviders() {
  return apiFetch<{ mode: 'demo' | 'real'; providers: ProviderInfo[]; realIntegrationRequired: boolean }>(
    '/api/connected/providers',
  );
}

export function fetchProviderAccounts(providerId: string) {
  return apiFetch<{
    accounts: Array<{
      externalAccountId: string;
      institutionName: string;
      accountType: string;
      maskedNumber: string;
      balance: number;
      currency: string;
    }>;
  }>(`/api/connected/providers/${encodeURIComponent(providerId)}/accounts`);
}

export function fetchConnectedOverview(period: DatePeriod, start?: string, end?: string) {
  const params = new URLSearchParams({ period });
  if (start) params.set('start', start);
  if (end) params.set('end', end);
  return apiFetch<ConnectedOverviewResponse>(`/api/connected/overview?${params.toString()}`);
}

export function fetchConnectedTransactions(params: {
  period: DatePeriod;
  start?: string;
  end?: string;
  filter?: string;
  category?: string;
  accountId?: string;
  channel?: string;
  paymentApp?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  const qs = new URLSearchParams();
  qs.set('period', params.period);
  if (params.start) qs.set('start', params.start);
  if (params.end) qs.set('end', params.end);
  if (params.filter) qs.set('filter', params.filter);
  if (params.category) qs.set('category', params.category);
  if (params.accountId) qs.set('accountId', params.accountId);
  if (params.channel) qs.set('channel', params.channel);
  if (params.paymentApp) qs.set('paymentApp', params.paymentApp);
  if (params.search) qs.set('search', params.search);
  qs.set('page', String(params.page || 1));
  qs.set('pageSize', String(params.pageSize || 8));
  return apiFetch<TransactionsResponse>(`/api/connected/transactions?${qs.toString()}`);
}

export function createConnection(providerId: string, selectedAccountIds: string[]) {
  return apiFetch<{
    connection: FinancialConnection;
    accounts: ConnectedAccount[];
    importedCount: number;
    duplicateCount: number;
  }>('/api/connected/connections', {
    method: 'POST',
    body: JSON.stringify({ providerId, selectedAccountIds }),
  });
}

export function syncConnection(connectionId: string) {
  return apiFetch<{ syncedAt: string; addedCount: number; duplicateCount: number }>(
    `/api/connected/connections/${encodeURIComponent(connectionId)}/sync`,
    { method: 'POST', body: '{}' },
  );
}

export function toggleConnectionAutoSync(connectionId: string, autoSync: boolean) {
  return apiFetch<{ connection: FinancialConnection }>(
    `/api/connected/connections/${encodeURIComponent(connectionId)}/autosync`,
    { method: 'PATCH', body: JSON.stringify({ autoSync }) },
  );
}

export function autoPollConnections() {
  return apiFetch<{ polled: number; addedCount: number; syncedAt?: string }>(
    '/api/connected/auto-poll',
    { method: 'POST', body: '{}' },
  );
}

export function simulateLiveTransaction() {
  return apiFetch<{
    event: { merchant: string; amount: number; direction: 'credit' | 'debit'; paymentApp: string | null };
    connectionName: string;
    syncedAt: string;
  }>('/api/connected/simulate-event', { method: 'POST', body: '{}' });
}

export function refreshConnectionConsent(connectionId: string) {
  return apiFetch(`/api/connected/connections/${encodeURIComponent(connectionId)}/consent/refresh`, {
    method: 'POST',
    body: '{}',
  });
}

export function revokeConnectionConsent(connectionId: string) {
  return apiFetch(`/api/connected/connections/${encodeURIComponent(connectionId)}/consent/revoke`, {
    method: 'POST',
    body: '{}',
  });
}

export function disconnectConnection(connectionId: string) {
  return apiFetch(`/api/connected/connections/${encodeURIComponent(connectionId)}`, {
    method: 'DELETE',
  });
}

export function removeLinkedAccount(accountId: string) {
  return apiFetch(`/api/connected/accounts/${encodeURIComponent(accountId)}`, {
    method: 'DELETE',
  });
}

export function toggleAccountDashboardInclusion(accountId: string, includeInDashboard: boolean) {
  return apiFetch<{ account: ConnectedAccount }>(
    `/api/connected/accounts/${encodeURIComponent(accountId)}/include`,
    { method: 'PATCH', body: JSON.stringify({ includeInDashboard }) },
  );
}

export function updateTransactionCategory(txId: string, category: string, rememberRule = true) {
  return apiFetch(`/api/connected/transactions/${encodeURIComponent(txId)}/category`, {
    method: 'PATCH',
    body: JSON.stringify({ category, rememberRule }),
  });
}

export function saveBudgetLimit(category: string, limit: number) {
  return apiFetch('/api/connected/budgets', {
    method: 'POST',
    body: JSON.stringify({ category, limit }),
  });
}

export function deleteBudgetLimit(id: string) {
  return apiFetch(`/api/connected/budgets/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function createSavingsGoal(title: string, targetAmount: number, savedAmount: number) {
  return apiFetch('/api/connected/goals', {
    method: 'POST',
    body: JSON.stringify({ title, targetAmount, savedAmount }),
  });
}

export function updateSavingsGoal(id: string, savedAmount: number) {
  return apiFetch(`/api/connected/goals/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ savedAmount }),
  });
}

export function deleteSavingsGoal(id: string) {
  return apiFetch(`/api/connected/goals/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function requestAiConnectedInsights(period: DatePeriod, start?: string, end?: string) {
  return apiFetch<{
    summary: string;
    observations: string[];
    suggestions: string[];
    periodLabel: string;
  }>('/api/connected/insights/ai', {
    method: 'POST',
    body: JSON.stringify({ consent: true, period, start, end }),
  });
}

export function deleteAllConnectedData() {
  return apiFetch('/api/connected/data', { method: 'DELETE' });
}
