import {
  appendAuditLog,
  ensureUser,
  readDb,
  writeDb,
} from './db.mjs';
import {
  buildDeterministicInsights,
  computeFinancialSummary,
  processAndMergeTransactions,
  resolveDateRange,
  SPENDING_CATEGORIES,
} from './engine.mjs';
import {
  generateDemoLiveTransaction,
  getActiveProviderAdapter,
  SUPPORTED_PROVIDERS,
} from './providers.mjs';

export async function handleConnectedAppsRoute({
  req,
  res,
  url,
  sendJson,
  readJsonBody,
  callOpenRouter,
  parseJsonResponse,
}) {
  const userIdHeader = req.headers['x-fincap-user-id'] || 'local-learner';
  const db = readDb();
  const userId = ensureUser(db, userIdHeader);
  const { mode, adapter, error: providerConfigError } = getActiveProviderAdapter();

  // ── GET /api/connected/providers ───────────────────────────────────────────
  if (req.method === 'GET' && url.pathname === '/api/connected/providers') {
    return sendJson(res, 200, {
      mode,
      providers: SUPPORTED_PROVIDERS,
      realIntegrationRequired: Boolean(providerConfigError),
    });
  }

  // ── GET /api/connected/overview ────────────────────────────────────────────
  if (req.method === 'GET' && url.pathname === '/api/connected/overview') {
    const period = url.searchParams.get('period') || 'this_month';
    const customStart = url.searchParams.get('start') || '';
    const customEnd = url.searchParams.get('end') || '';
    const range = resolveDateRange(period, customStart, customEnd);

    const connections = db.financial_connections.filter((c) => c.userId === userId);
    const accounts = db.financial_accounts.filter((a) => a.userId === userId);
    const consents = db.consents.filter((c) => c.userId === userId);
    const userTxs = db.transactions.filter((t) => t.userId === userId);
    const includedAccountIds = new Set(
      accounts.filter((a) => a.includeInDashboard !== false).map((a) => a.id),
    );
    const includedTxs = userTxs.filter((t) => includedAccountIds.has(t.accountId));
    const budgets = db.budgets.filter((b) => b.userId === userId);
    const savingsGoals = db.savings_goals.filter((g) => g.userId === userId);
    const syncJobs = db.sync_jobs.filter((j) => j.userId === userId).slice(0, 12);
    const auditLogs = db.audit_logs.filter((l) => l.userId === userId).slice(0, 15);

    const summary = computeFinancialSummary(includedTxs, range);
    const prevRange = resolveDateRange('last_month');
    const prevSummary = computeFinancialSummary(includedTxs, prevRange);

    const budgetsWithSpend = budgets.map((b) => {
      const spent =
        b.category === 'ALL'
          ? summary.totalSpent
          : summary.categoryBreakdown.find((c) => c.category === b.category)?.amount || 0;
      const remaining = b.limit - spent;
      const percent = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
      return { ...b, spent, remaining, percent };
    });

    const insights = buildDeterministicInsights({
      current: summary,
      previous: prevSummary,
      budgets: budgetsWithSpend,
      periodLabel: range.label,
    });

    return sendJson(res, 200, {
      mode,
      isDemo: mode === 'demo',
      periodLabel: range.label,
      connections,
      accounts,
      consents,
      summary,
      previousMonthSummary: {
        totalReceived: prevSummary.totalReceived,
        totalSpent: prevSummary.totalSpent,
      },
      budgets: budgetsWithSpend,
      savingsGoals,
      insights,
      syncJobs,
      auditLogs,
      categories: SPENDING_CATEGORIES,
    });
  }

  // ── GET /api/connected/transactions ────────────────────────────────────────
  if (req.method === 'GET' && url.pathname === '/api/connected/transactions') {
    const period = url.searchParams.get('period') || 'this_month';
    const customStart = url.searchParams.get('start') || '';
    const customEnd = url.searchParams.get('end') || '';
    const range = resolveDateRange(period, customStart, customEnd);

    const filterType = url.searchParams.get('filter') || 'all';
    const category = url.searchParams.get('category') || 'all';
    const accountId = url.searchParams.get('accountId') || 'all';
    const channel = url.searchParams.get('channel') || 'all';
    const paymentApp = url.searchParams.get('paymentApp') || 'all';
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const pageSize = Math.min(50, Math.max(5, Number(url.searchParams.get('pageSize')) || 10));

    const includedAccountIds = new Set(
      db.financial_accounts
        .filter((a) => a.userId === userId && a.includeInDashboard !== false)
        .map((a) => a.id),
    );

    let list = db.transactions.filter((tx) => {
      if (tx.userId !== userId) return false;
      if (accountId === 'all' && !includedAccountIds.has(tx.accountId)) return false;
      const t = new Date(tx.date).getTime();
      return t >= range.start.getTime() && t <= range.end.getTime();
    });

    if (filterType === 'received') {
      list = list.filter((tx) => tx.direction === 'credit' && tx.type !== 'own_account_transfer' && tx.type !== 'refund');
    } else if (filterType === 'spent') {
      list = list.filter((tx) => tx.direction === 'debit' && tx.type !== 'own_account_transfer' && tx.status === 'completed');
    } else if (filterType === 'transfers') {
      list = list.filter((tx) => tx.type === 'own_account_transfer');
    } else if (filterType === 'refunds') {
      list = list.filter((tx) => tx.type === 'refund');
    }

    if (category !== 'all') list = list.filter((tx) => tx.category === category);
    if (accountId !== 'all') list = list.filter((tx) => tx.accountId === accountId);
    if (channel !== 'all') list = list.filter((tx) => tx.paymentChannel === channel);
    if (paymentApp !== 'all') list = list.filter((tx) => tx.paymentApp === paymentApp);
    if (search) {
      list = list.filter((tx) =>
        `${tx.description} ${tx.merchant} ${tx.category} ${tx.paymentApp || ''}`
          .toLowerCase()
          .includes(search),
      );
    }

    list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const items = list.slice((safePage - 1) * pageSize, safePage * pageSize);

    return sendJson(res, 200, { items, total, page: safePage, totalPages, pageSize });
  }

  // ── POST /api/connected/connections (Authorize + Import) ───────────────────
  if (req.method === 'POST' && url.pathname === '/api/connected/connections') {
    if (!adapter) {
      return sendJson(res, 503, { error: 'PROVIDER_UNAVAILABLE', message: providerConfigError });
    }
    const body = await readJsonBody(req);
    const providerId = String(body.providerId || '').trim();
    const selectedExternalIds = Array.isArray(body.selectedAccountIds)
      ? body.selectedAccountIds.map(String)
      : null;

    const session = await adapter.connect(providerId);
    const auth = await adapter.authorize({ sessionId: session.sessionId, providerId });
    const availableAccounts = await adapter.fetchAccounts(providerId);

    const chosenAccounts = selectedExternalIds?.length
      ? availableAccounts.filter((a) => selectedExternalIds.includes(a.externalAccountId))
      : availableAccounts;

    if (chosenAccounts.length === 0) {
      return sendJson(res, 400, {
        error: 'NO_ACCOUNTS_SELECTED',
        message: 'Select at least one eligible account to connect.',
      });
    }

    const nowIso = new Date().toISOString();
    const connectionId = `conn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const consentId = auth.consentId;

    const connection = {
      id: connectionId,
      userId,
      providerId,
      providerName: session.provider.name,
      shortCode: session.provider.shortCode,
      connectionMethod: session.provider.connectionMethod,
      status: 'connected',
      autoSync: true,
      isDemo: mode === 'demo',
      consentId,
      lastSyncedAt: nowIso,
      createdAt: nowIso,
    };

    const consent = {
      id: consentId,
      userId,
      connectionId,
      providerName: session.provider.name,
      scope: ['account_summary', 'transactions_90d'],
      purpose: 'Unified personal finance tracking and budgeting inside FINCAP',
      status: 'active',
      grantedAt: nowIso,
      expiresAt: auth.expiresAt,
    };

    const createdAccounts = chosenAccounts.map((a) => ({
      id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      connectionId,
      providerId,
      institutionName: a.institutionName,
      accountType: a.accountType,
      maskedNumber: a.maskedNumber,
      externalAccountId: a.externalAccountId,
      balance: a.balance,
      currency: a.currency,
      status: 'connected',
      includeInDashboard: true,
      lastSyncedAt: nowIso,
    }));

    db.financial_connections.push(connection);
    db.consents.push(consent);
    db.financial_accounts.push(...createdAccounts);

    const rawTxs = await adapter.fetchTransactions({
      providerId,
      selectedAccounts: createdAccounts,
    });

    const userAccounts = db.financial_accounts.filter((a) => a.userId === userId);
    const customRules = db.transaction_categories.filter((r) => r.userId === userId);
    const merged = processAndMergeTransactions({
      existingTransactions: db.transactions,
      incomingRecords: rawTxs,
      userAccounts,
      customRules,
      userId,
      importSource: `${mode}:${providerId}`,
    });

    db.transactions = merged.transactions;
    db.sync_jobs.unshift({
      id: `sync-${Date.now()}`,
      userId,
      connectionId,
      providerName: session.provider.name,
      status: 'success',
      addedCount: merged.addedCount,
      duplicateCount: merged.duplicateCount,
      timestamp: nowIso,
    });
    db.sync_jobs = db.sync_jobs.slice(0, 40);

    appendAuditLog(db, {
      userId,
      action: 'CONNECTION_CREATED',
      targetType: 'financial_connection',
      targetId: connectionId,
      details: `Connected ${session.provider.name} (${createdAccounts.length} account(s), ${merged.addedCount} tx imported, mode=${mode})`,
    });

    writeDb(db);
    return sendJson(res, 201, {
      connection,
      accounts: createdAccounts,
      consent,
      importedCount: merged.addedCount,
      duplicateCount: merged.duplicateCount,
    });
  }

  // ── GET /api/connected/providers/:id/accounts (for wizard Step 4) ──────────
  if (req.method === 'GET' && url.pathname.startsWith('/api/connected/providers/') && url.pathname.endsWith('/accounts')) {
    if (!adapter) {
      return sendJson(res, 503, { error: 'PROVIDER_UNAVAILABLE', message: providerConfigError });
    }
    const parts = url.pathname.split('/');
    const providerId = parts[4];
    const accounts = await adapter.fetchAccounts(providerId);
    return sendJson(res, 200, { accounts });
  }

  // ── POST /api/connected/connections/:id/sync ───────────────────────────────
  const syncMatch = url.pathname.match(/^\/api\/connected\/connections\/([^/]+)\/sync$/);
  if (req.method === 'POST' && syncMatch) {
    if (!adapter) {
      return sendJson(res, 503, { error: 'PROVIDER_UNAVAILABLE', message: providerConfigError });
    }
    const connId = syncMatch[1];
    const conn = db.financial_connections.find((c) => c.id === connId && c.userId === userId);
    if (!conn) return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Connection not found' });

    const consent = db.consents.find((c) => c.id === conn.consentId && c.userId === userId);
    if (consent && consent.status !== 'active') {
      return sendJson(res, 403, {
        error: 'CONSENT_REVOKED',
        message: 'Consent is revoked. Refresh consent before syncing.',
      });
    }

    const connAccounts = db.financial_accounts.filter((a) => a.connectionId === connId && a.userId === userId);
    const rawTxs = await adapter.fetchTransactions({
      providerId: conn.providerId,
      selectedAccounts: connAccounts,
    });

    const userAccounts = db.financial_accounts.filter((a) => a.userId === userId);
    const customRules = db.transaction_categories.filter((r) => r.userId === userId);
    const merged = processAndMergeTransactions({
      existingTransactions: db.transactions,
      incomingRecords: rawTxs,
      userAccounts,
      customRules,
      userId,
      importSource: `${mode}:${conn.providerId}`,
    });

    const nowIso = new Date().toISOString();
    conn.lastSyncedAt = nowIso;
    for (const acc of connAccounts) acc.lastSyncedAt = nowIso;
    db.transactions = merged.transactions;
    db.sync_jobs.unshift({
      id: `sync-${Date.now()}`,
      userId,
      connectionId: connId,
      providerName: conn.providerName,
      status: 'success',
      addedCount: merged.addedCount,
      duplicateCount: merged.duplicateCount,
      timestamp: nowIso,
    });
    appendAuditLog(db, {
      userId,
      action: 'CONNECTION_SYNCED',
      targetType: 'financial_connection',
      targetId: connId,
      details: `Synced ${conn.providerName}: +${merged.addedCount} new, ${merged.duplicateCount} duplicates skipped`,
    });

    writeDb(db);
    return sendJson(res, 200, {
      syncedAt: nowIso,
      addedCount: merged.addedCount,
      duplicateCount: merged.duplicateCount,
    });
  }

  // ── PATCH /api/connected/connections/:id/autosync ──────────────────────────
  const autoSyncMatch = url.pathname.match(/^\/api\/connected\/connections\/([^/]+)\/autosync$/);
  if (req.method === 'PATCH' && autoSyncMatch) {
    const connId = autoSyncMatch[1];
    const body = await readJsonBody(req);
    const conn = db.financial_connections.find((c) => c.id === connId && c.userId === userId);
    if (!conn) return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Connection not found' });
    conn.autoSync = Boolean(body.autoSync);
    appendAuditLog(db, {
      userId,
      action: conn.autoSync ? 'AUTOSYNC_ENABLED' : 'AUTOSYNC_PAUSED',
      targetType: 'financial_connection',
      targetId: connId,
      details: `${conn.autoSync ? 'Enabled' : 'Paused'} automatic live sync for ${conn.providerName}`,
    });
    writeDb(db);
    return sendJson(res, 200, { connection: conn });
  }

  // ── POST /api/connected/auto-poll (automatic incremental sync) ─────────────
  if (req.method === 'POST' && url.pathname === '/api/connected/auto-poll') {
    if (!adapter) {
      return sendJson(res, 503, { error: 'PROVIDER_UNAVAILABLE', message: providerConfigError });
    }
    const activeConns = db.financial_connections.filter(
      (c) => c.userId === userId && c.status === 'connected' && c.autoSync !== false,
    );
    if (activeConns.length === 0) {
      return sendJson(res, 200, { polled: 0, addedCount: 0, newTransactions: [] });
    }

    let totalAdded = 0;
    const nowIso = new Date().toISOString();
    const userAccounts = db.financial_accounts.filter((a) => a.userId === userId);
    const customRules = db.transaction_categories.filter((r) => r.userId === userId);

    for (const conn of activeConns) {
      const connAccounts = userAccounts.filter((a) => a.connectionId === conn.id);
      if (connAccounts.length === 0) continue;
      const rawTxs = await adapter.fetchTransactions({
        providerId: conn.providerId,
        selectedAccounts: connAccounts,
      });
      const merged = processAndMergeTransactions({
        existingTransactions: db.transactions,
        incomingRecords: rawTxs,
        userAccounts,
        customRules,
        userId,
        importSource: `${mode}:autosync:${conn.providerId}`,
      });
      db.transactions = merged.transactions;
      totalAdded += merged.addedCount;
      conn.lastSyncedAt = nowIso;
      for (const acc of connAccounts) acc.lastSyncedAt = nowIso;
    }

    writeDb(db);
    return sendJson(res, 200, { polled: activeConns.length, addedCount: totalAdded, syncedAt: nowIso });
  }

  // ── POST /api/connected/simulate-event (Demo Mode live txn trigger) ────────
  if (req.method === 'POST' && url.pathname === '/api/connected/simulate-event') {
    if (mode !== 'demo') {
      return sendJson(res, 400, {
        error: 'DEMO_ONLY',
        message: 'Live event simulation is only available in Demo Mode.',
      });
    }
    const activeConns = db.financial_connections.filter(
      (c) => c.userId === userId && c.status === 'connected' && c.autoSync !== false,
    );
    if (activeConns.length === 0) {
      return sendJson(res, 400, {
        error: 'NO_ACTIVE_AUTOSYNC',
        message: 'Connect an account or UPI app with Auto-Sync enabled first.',
      });
    }

    const conn = activeConns[Math.floor(Math.random() * activeConns.length)];
    const userAccounts = db.financial_accounts.filter((a) => a.userId === userId);
    const connAccounts = userAccounts.filter((a) => a.connectionId === conn.id);
    const targetAcc = connAccounts[0];
    if (!targetAcc) {
      return sendJson(res, 400, { error: 'NO_ACCOUNT', message: 'No linked account found.' });
    }

    const liveEvent = generateDemoLiveTransaction({
      account: targetAcc,
      providerId: conn.providerId,
    });
    const customRules = db.transaction_categories.filter((r) => r.userId === userId);
    const merged = processAndMergeTransactions({
      existingTransactions: db.transactions,
      incomingRecords: [liveEvent],
      userAccounts,
      customRules,
      userId,
      importSource: `demo:auto_event:${conn.providerId}`,
    });

    const nowIso = new Date().toISOString();
    db.transactions = merged.transactions;
    if (liveEvent.direction === 'credit') {
      targetAcc.balance += liveEvent.amount;
    } else {
      targetAcc.balance -= liveEvent.amount;
    }
    conn.lastSyncedAt = nowIso;
    targetAcc.lastSyncedAt = nowIso;

    db.sync_jobs.unshift({
      id: `sync-${Date.now()}`,
      userId,
      connectionId: conn.id,
      providerName: conn.providerName,
      status: 'auto_sync',
      addedCount: merged.addedCount,
      duplicateCount: 0,
      timestamp: nowIso,
    });
    appendAuditLog(db, {
      userId,
      action: 'AUTO_SYNC_TRANSACTION',
      targetType: 'transaction',
      targetId: conn.id,
      details: `Auto-fetched ${liveEvent.direction === 'credit' ? '+' : '-'}₹${liveEvent.amount} (${liveEvent.merchant}) via ${conn.providerName}`,
    });

    writeDb(db);
    return sendJson(res, 201, {
      event: liveEvent,
      connectionName: conn.providerName,
      syncedAt: nowIso,
    });
  }

  // ── Consent refresh / revoke ───────────────────────────────────────────────
  const consentMatch = url.pathname.match(/^\/api\/connected\/connections\/([^/]+)\/consent\/(refresh|revoke)$/);
  if (req.method === 'POST' && consentMatch) {
    const [, connId, action] = consentMatch;
    const conn = db.financial_connections.find((c) => c.id === connId && c.userId === userId);
    if (!conn) return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Connection not found' });

    const consentIdx = db.consents.findIndex((c) => c.id === conn.consentId && c.userId === userId);
    if (consentIdx === -1) return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Consent not found' });

    if (action === 'refresh') {
      db.consents[consentIdx] = await adapter.refreshConsent(db.consents[consentIdx]);
      conn.status = 'connected';
      appendAuditLog(db, {
        userId,
        action: 'CONSENT_REFRESHED',
        targetType: 'consent',
        targetId: conn.consentId,
        details: `Refreshed consent for ${conn.providerName}`,
      });
    } else {
      db.consents[consentIdx] = await adapter.revokeConsent(db.consents[consentIdx]);
      conn.status = 'consent_revoked';
      appendAuditLog(db, {
        userId,
        action: 'CONSENT_REVOKED',
        targetType: 'consent',
        targetId: conn.consentId,
        details: `Revoked consent for ${conn.providerName}`,
      });
    }

    writeDb(db);
    return sendJson(res, 200, { consent: db.consents[consentIdx], connection: conn });
  }

  // ── DELETE /api/connected/connections/:id ──────────────────────────────────
  const delConnMatch = url.pathname.match(/^\/api\/connected\/connections\/([^/]+)$/);
  if (req.method === 'DELETE' && delConnMatch) {
    const connId = delConnMatch[1];
    const conn = db.financial_connections.find((c) => c.id === connId && c.userId === userId);
    if (!conn) return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Connection not found' });

    const accountIds = new Set(
      db.financial_accounts
        .filter((a) => a.connectionId === connId && a.userId === userId)
        .map((a) => a.id),
    );

    db.financial_connections = db.financial_connections.filter((c) => !(c.id === connId && c.userId === userId));
    db.financial_accounts = db.financial_accounts.filter((a) => !(a.connectionId === connId && a.userId === userId));
    db.consents = db.consents.filter((c) => !(c.connectionId === connId && c.userId === userId));
    db.transactions = db.transactions.filter((t) => !(t.userId === userId && accountIds.has(t.accountId)));

    appendAuditLog(db, {
      userId,
      action: 'CONNECTION_DISCONNECTED',
      targetType: 'financial_connection',
      targetId: connId,
      details: `Disconnected ${conn.providerName} and removed associated accounts/transactions`,
    });

    writeDb(db);
    return sendJson(res, 200, { disconnected: true, connectionId: connId });
  }

  // ── DELETE /api/connected/accounts/:id (remove a single linked account) ────
  const delAccMatch = url.pathname.match(/^\/api\/connected\/accounts\/([^/]+)$/);
  if (req.method === 'DELETE' && delAccMatch) {
    const accId = delAccMatch[1];
    const acc = db.financial_accounts.find((a) => a.id === accId && a.userId === userId);
    if (!acc) return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Account not found' });

    db.financial_accounts = db.financial_accounts.filter((a) => !(a.id === accId && a.userId === userId));
    db.transactions = db.transactions.filter((t) => !(t.userId === userId && t.accountId === accId));

    // If no accounts remain on the parent connection, remove the connection & consent too
    const remainingForConn = db.financial_accounts.filter(
      (a) => a.connectionId === acc.connectionId && a.userId === userId,
    );
    if (remainingForConn.length === 0) {
      db.financial_connections = db.financial_connections.filter(
        (c) => !(c.id === acc.connectionId && c.userId === userId),
      );
      db.consents = db.consents.filter(
        (c) => !(c.connectionId === acc.connectionId && c.userId === userId),
      );
    }

    appendAuditLog(db, {
      userId,
      action: 'ACCOUNT_REMOVED',
      targetType: 'financial_account',
      targetId: accId,
      details: `Removed ${acc.institutionName} (${acc.maskedNumber}) and its transactions`,
    });

    writeDb(db);
    return sendJson(res, 200, { removed: true, accountId: accId });
  }

  // ── PATCH /api/connected/accounts/:id/include ──────────────────────────────
  const includeMatch = url.pathname.match(/^\/api\/connected\/accounts\/([^/]+)\/include$/);
  if (req.method === 'PATCH' && includeMatch) {
    const accId = includeMatch[1];
    const body = await readJsonBody(req);
    const acc = db.financial_accounts.find((a) => a.id === accId && a.userId === userId);
    if (!acc) return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Account not found' });

    acc.includeInDashboard = Boolean(body.includeInDashboard);
    appendAuditLog(db, {
      userId,
      action: acc.includeInDashboard ? 'ACCOUNT_INCLUDED_IN_DASHBOARD' : 'ACCOUNT_EXCLUDED_FROM_DASHBOARD',
      targetType: 'financial_account',
      targetId: accId,
      details: `${acc.includeInDashboard ? 'Included' : 'Excluded'} ${acc.institutionName} (${acc.maskedNumber}) in Dashboard analytics`,
    });

    writeDb(db);
    return sendJson(res, 200, { account: acc });
  }

  // ── PATCH /api/connected/transactions/:id/category ─────────────────────────
  const catMatch = url.pathname.match(/^\/api\/connected\/transactions\/([^/]+)\/category$/);
  if (req.method === 'PATCH' && catMatch) {
    const txId = catMatch[1];
    const body = await readJsonBody(req);
    const category = String(body.category || '').trim();
    if (!SPENDING_CATEGORIES.includes(category)) {
      return sendJson(res, 400, { error: 'INVALID_CATEGORY', message: 'Unsupported spending category.' });
    }

    const tx = db.transactions.find((t) => t.id === txId && t.userId === userId);
    if (!tx) return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Transaction not found' });

    tx.category = category;
    tx.needsReview = false;

    // Remember merchant correction for future syncs
    if (body.rememberRule !== false && tx.merchant && tx.merchant !== 'Unknown') {
      const existingRule = db.transaction_categories.find(
        (r) => r.userId === userId && r.merchantKey.toLowerCase() === tx.merchant.toLowerCase(),
      );
      if (existingRule) {
        existingRule.category = category;
      } else {
        db.transaction_categories.push({
          id: `catrule-${Date.now()}`,
          userId,
          merchantKey: tx.merchant,
          category,
        });
      }
    }

    appendAuditLog(db, {
      userId,
      action: 'CATEGORY_UPDATED',
      targetType: 'transaction',
      targetId: txId,
      details: `Updated "${tx.merchant}" category to ${category}`,
    });

    writeDb(db);
    return sendJson(res, 200, { transaction: tx });
  }

  // ── Budgets CRUD ───────────────────────────────────────────────────────────
  if (req.method === 'POST' && url.pathname === '/api/connected/budgets') {
    const body = await readJsonBody(req);
    const category = String(body.category || 'ALL').trim();
    const limit = Math.max(100, Number(body.limit) || 0);
    if (!limit) return sendJson(res, 400, { error: 'INVALID_LIMIT', message: 'Enter a valid budget limit.' });

    const existing = db.budgets.find((b) => b.userId === userId && b.category === category);
    if (existing) {
      existing.limit = limit;
      existing.updatedAt = new Date().toISOString();
    } else {
      db.budgets.push({
        id: `bdg-${Date.now()}`,
        userId,
        category,
        limit,
        createdAt: new Date().toISOString(),
      });
    }
    writeDb(db);
    return sendJson(res, 200, { ok: true });
  }

  const delBudgetMatch = url.pathname.match(/^\/api\/connected\/budgets\/([^/]+)$/);
  if (req.method === 'DELETE' && delBudgetMatch) {
    db.budgets = db.budgets.filter((b) => !(b.id === delBudgetMatch[1] && b.userId === userId));
    writeDb(db);
    return sendJson(res, 200, { deleted: true });
  }

  // ── Savings Goals CRUD ─────────────────────────────────────────────────────
  if (req.method === 'POST' && url.pathname === '/api/connected/goals') {
    const body = await readJsonBody(req);
    const title = String(body.title || '').trim().slice(0, 80);
    const targetAmount = Math.max(100, Number(body.targetAmount) || 0);
    const savedAmount = Math.max(0, Number(body.savedAmount) || 0);
    if (!title || !targetAmount) {
      return sendJson(res, 400, { error: 'INVALID_GOAL', message: 'Provide goal title and target amount.' });
    }
    db.savings_goals.push({
      id: `goal-${Date.now()}`,
      userId,
      title,
      targetAmount,
      savedAmount,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return sendJson(res, 201, { ok: true });
  }

  const patchGoalMatch = url.pathname.match(/^\/api\/connected\/goals\/([^/]+)$/);
  if (req.method === 'PATCH' && patchGoalMatch) {
    const body = await readJsonBody(req);
    const goal = db.savings_goals.find((g) => g.id === patchGoalMatch[1] && g.userId === userId);
    if (!goal) return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Goal not found' });
    goal.savedAmount = Math.max(0, Number(body.savedAmount ?? goal.savedAmount));
    writeDb(db);
    return sendJson(res, 200, { goal });
  }

  if (req.method === 'DELETE' && patchGoalMatch) {
    db.savings_goals = db.savings_goals.filter((g) => !(g.id === patchGoalMatch[1] && g.userId === userId));
    writeDb(db);
    return sendJson(res, 200, { deleted: true });
  }

  // ── POST /api/connected/insights/ai (explicit user consent) ────────────────
  if (req.method === 'POST' && url.pathname === '/api/connected/insights/ai') {
    const body = await readJsonBody(req);
    if (body.consent !== true) {
      return sendJson(res, 400, {
        error: 'CONSENT_REQUIRED',
        message: 'Explicit user consent is required before sending aggregated figures to AI.',
      });
    }
    const period = String(body.period || 'this_month');
    const range = resolveDateRange(period, body.start, body.end);
    const includedIds = new Set(
      db.financial_accounts
        .filter((a) => a.userId === userId && a.includeInDashboard !== false)
        .map((a) => a.id),
    );
    const userTxs = db.transactions.filter(
      (t) => t.userId === userId && includedIds.has(t.accountId),
    );
    const summary = computeFinancialSummary(userTxs, range);

    const INSIGHTS_SCHEMA = {
      type: 'object',
      properties: {
        summary: { type: 'string' },
        observations: { type: 'array', items: { type: 'string' } },
        suggestions: { type: 'array', items: { type: 'string' } },
      },
      required: ['summary', 'observations', 'suggestions'],
      additionalProperties: false,
    };

    const raw = await callOpenRouter({
      systemPrompt: `You are FinCap Personal Finance Insights Analyst in India.
Use ONLY the exact aggregated numbers provided below for "${range.label}". Never invent figures or recommend specific investments, stocks, or financial products.
Clearly distinguish factual observations from practical budgeting suggestions. Use ₹ symbols.`,
      userPrompt: `Analyzed period: ${range.label}\nAggregated metrics (no raw account numbers or PII): ${JSON.stringify({
        totalReceived: summary.totalReceived,
        totalSpent: summary.totalSpent,
        netCashFlow: summary.netCashFlow,
        savingsRate: summary.savingsRate,
        internalTransfersExcluded: summary.internalTransferTotal,
        topCategories: summary.categoryBreakdown.slice(0, 5),
      })}`,
      jsonSchema: INSIGHTS_SCHEMA,
      maxTokens: 900,
    });

    appendAuditLog(db, {
      userId,
      action: 'AI_INSIGHTS_GENERATED',
      targetType: 'analytics',
      details: `User-consented AI insights generated for ${range.label}`,
    });
    writeDb(db);

    return sendJson(res, 200, { ...parseJsonResponse(raw), periodLabel: range.label });
  }

  // ── DELETE /api/connected/data (delete all financial data for user) ────────
  if (req.method === 'DELETE' && url.pathname === '/api/connected/data') {
    db.financial_connections = db.financial_connections.filter((c) => c.userId !== userId);
    db.financial_accounts = db.financial_accounts.filter((a) => a.userId !== userId);
    db.consents = db.consents.filter((c) => c.userId !== userId);
    db.transactions = db.transactions.filter((t) => t.userId !== userId);
    db.transaction_categories = db.transaction_categories.filter((r) => r.userId !== userId);
    db.budgets = db.budgets.filter((b) => b.userId !== userId);
    db.savings_goals = db.savings_goals.filter((g) => g.userId !== userId);
    db.sync_jobs = db.sync_jobs.filter((j) => j.userId !== userId);
    appendAuditLog(db, {
      userId,
      action: 'ALL_CONNECTED_DATA_DELETED',
      targetType: 'user',
      targetId: userId,
      details: 'User deleted all connected accounts, consents, transactions, budgets, and goals.',
    });
    writeDb(db);
    return sendJson(res, 200, { deleted: true });
  }

  return sendJson(res, 404, { error: 'NOT_FOUND', message: 'Connected Apps route not found' });
}
