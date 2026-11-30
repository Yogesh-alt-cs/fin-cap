export const SPENDING_CATEGORIES = [
  'Food and Dining',
  'Shopping',
  'Transportation',
  'Education',
  'Healthcare',
  'Entertainment',
  'Bills and Utilities',
  'Rent and Housing',
  'Travel',
  'Personal Care',
  'Transfers',
  'Income',
  'Other',
];

const CATEGORY_RULES = [
  { category: 'Food and Dining', keywords: ['swiggy', 'zomato', 'chai', 'cafe', 'restaurant', 'bakery', 'grocery', 'blinkit', 'zepto', 'bigbasket', 'dmart'] },
  { category: 'Shopping', keywords: ['amazon', 'flipkart', 'myntra', 'ajio', 'nykaa', 'retail', 'mall', 'electronics'] },
  { category: 'Transportation', keywords: ['uber', 'ola', 'rapido', 'metro', 'irctc', 'petrol', 'fuel', 'fastag', 'auto'] },
  { category: 'Education', keywords: ['udemy', 'coursera', 'book', 'tuition', 'college', 'exam', 'stationery'] },
  { category: 'Healthcare', keywords: ['apollo', 'pharmeasy', '1mg', 'clinic', 'hospital', 'pharmacy', 'medical', 'lab'] },
  { category: 'Entertainment', keywords: ['netflix', 'spotify', 'bookmyshow', 'prime', 'hotstar', 'youtube', 'cinema', 'gaming'] },
  { category: 'Bills and Utilities', keywords: ['jio', 'airtel', 'vi ', 'electricity', 'bescom', 'water', 'gas', 'broadband', 'recharge', 'bill'] },
  { category: 'Rent and Housing', keywords: ['rent', 'landlord', 'maintenance', 'society', 'housing', 'broker'] },
  { category: 'Travel', keywords: ['indigo', 'makemytrip', 'redbus', 'hotel', 'flight', 'oyo'] },
  { category: 'Personal Care', keywords: ['salon', 'haircut', 'gym', 'fitness', 'wellness'] },
];

export function inferCategory({ description, merchant, type, customRules = [] }) {
  if (type === 'own_account_transfer') {
    return { category: 'Transfers', uncertain: false };
  }
  if (type === 'money_received' || type === 'cashback' || type === 'loan_received') {
    return { category: 'Income', uncertain: false };
  }

  const haystack = `${merchant || ''} ${description || ''}`.toLowerCase();

  // Check user-remembered merchant corrections first
  for (const rule of customRules) {
    if (rule.merchantKey && haystack.includes(rule.merchantKey.toLowerCase())) {
      return { category: rule.category, uncertain: false };
    }
  }

  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => haystack.includes(kw))) {
      return { category: rule.category, uncertain: false };
    }
  }

  return { category: 'Other', uncertain: true };
}

/**
 * Centralized Transaction Processing Engine:
 * - Normalizes imported records into canonical schema
 * - Detects duplicates by externalRef OR (day + amount + merchant + direction)
 * - Detects own-account internal transfers across user's connected accounts
 * - Categorizes expenses & flags uncertain items for review
 */
export function processAndMergeTransactions({
  existingTransactions,
  incomingRecords,
  userAccounts,
  customRules,
  userId,
  importSource,
}) {
  const next = [...existingTransactions];
  const userAccountIds = new Set(userAccounts.map((a) => a.id));

  let addedCount = 0;
  let duplicateCount = 0;
  let updatedCount = 0;

  for (const raw of incomingRecords) {
    const day = String(raw.date || '').slice(0, 10);
    const amount = Math.abs(Number(raw.amount) || 0);
    const merchant = String(raw.merchant || raw.counterparty || 'Unknown').trim();
    const direction = raw.direction === 'credit' ? 'credit' : 'debit';

    // 1. Exact externalRef match (update status if changed, e.g. pending -> completed)
    const exactMatchIdx = next.findIndex(
      (tx) =>
        tx.userId === userId &&
        tx.accountId === raw.accountId &&
        raw.externalRef &&
        tx.externalRef === raw.externalRef,
    );

    if (exactMatchIdx !== -1) {
      if (next[exactMatchIdx].status !== raw.status) {
        next[exactMatchIdx] = {
          ...next[exactMatchIdx],
          status: raw.status || next[exactMatchIdx].status,
        };
        updatedCount += 1;
      } else {
        duplicateCount += 1;
      }
      continue;
    }

    // 2. Fuzzy duplicate check across overlapping sources
    const fuzzyDup = next.some(
      (tx) =>
        tx.userId === userId &&
        tx.accountId === raw.accountId &&
        String(tx.date).slice(0, 10) === day &&
        Math.abs(tx.amount - amount) < 0.01 &&
        tx.direction === direction &&
        tx.merchant.toLowerCase() === merchant.toLowerCase(),
    );

    if (fuzzyDup) {
      duplicateCount += 1;
      continue;
    }

    const type = raw.type || (direction === 'credit' ? 'money_received' : 'money_sent');
    const inferred = raw.category && SPENDING_CATEGORIES.includes(raw.category)
      ? { category: raw.category, uncertain: false }
      : inferCategory({ description: raw.description, merchant, type, customRules });

    next.push({
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId,
      accountId: raw.accountId,
      externalRef: raw.externalRef || `REF-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      description: String(raw.description || merchant).trim(),
      merchant,
      amount,
      currency: 'INR',
      direction,
      type,
      category: inferred.category,
      needsReview: Boolean(raw.needsReview ?? inferred.uncertain),
      date: raw.date || new Date().toISOString(),
      paymentChannel: raw.paymentChannel || 'UPI',
      // Only attribute paymentApp if source metadata reliably identifies it
      paymentApp: raw.paymentApp || null,
      status: raw.status || 'completed',
      originalTxRef: raw.originalTxRef || null,
      importSource: importSource || 'demo_aa_adapter',
      createdAt: new Date().toISOString(),
    });
    addedCount += 1;
  }

  // 3. Cross-account internal transfer detection (within 48h, identical amount, opposite directions, different accounts owned by user)
  const userTxs = next.filter((tx) => tx.userId === userId && tx.status === 'completed');
  for (const debitTx of userTxs) {
    if (debitTx.direction !== 'debit' || debitTx.type === 'own_account_transfer') continue;
    const debitTime = new Date(debitTx.date).getTime();

    const matchingCredit = userTxs.find((creditTx) => {
      if (creditTx.direction !== 'credit') return false;
      if (creditTx.accountId === debitTx.accountId) return false;
      if (!userAccountIds.has(creditTx.accountId)) return false;
      if (Math.abs(creditTx.amount - debitTx.amount) > 0.01) return false;
      const diffHours = Math.abs(new Date(creditTx.date).getTime() - debitTime) / 3_600_000;
      const looksLikeSelfTransfer =
        /self|own account|transfer/i.test(`${debitTx.description} ${creditTx.description}`);
      return diffHours <= 48 && looksLikeSelfTransfer;
    });

    if (matchingCredit) {
      debitTx.type = 'own_account_transfer';
      debitTx.category = 'Transfers';
      debitTx.needsReview = false;
      matchingCredit.type = 'own_account_transfer';
      matchingCredit.category = 'Transfers';
      matchingCredit.needsReview = false;
    }
  }

  return {
    transactions: next,
    addedCount,
    duplicateCount,
    updatedCount,
  };
}

export function resolveDateRange(period, customStart, customEnd) {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  let start;

  if (period === 'this_week') {
    const day = now.getDay();
    const diff = day === 0 ? 6 : day - 1;
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diff, 0, 0, 0, 0);
  } else if (period === 'last_month') {
    start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
    const lmEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    return { start, end: lmEnd, label: 'Last month' };
  } else if (period === 'last_3_months') {
    start = new Date(now.getFullYear(), now.getMonth() - 2, 1, 0, 0, 0, 0);
    return { start, end, label: 'Last 3 months' };
  } else if (period === 'custom' && customStart && customEnd) {
    const s = new Date(`${customStart}T00:00:00`);
    const e = new Date(`${customEnd}T23:59:59`);
    if (!Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime())) {
      return { start: s, end: e, label: `${customStart} to ${customEnd}` };
    }
    start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  } else {
    // default: this_month
    start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return { start, end, label: 'This month' };
  }

  return {
    start,
    end,
    label: period === 'this_week' ? 'This week' : 'This month',
  };
}

export function computeFinancialSummary(transactions, { start, end }) {
  const inRange = transactions.filter((tx) => {
    const t = new Date(tx.date).getTime();
    return t >= start.getTime() && t <= end.getTime();
  });

  let totalReceived = 0;
  let totalSpent = 0;
  let cashbackTotal = 0;
  let refundTotal = 0;
  let internalTransferTotal = 0;
  let loanReceivedTotal = 0;
  let loanRepaymentTotal = 0;
  let pendingCount = 0;
  let failedCount = 0;

  const categoryTotals = {};
  const dailyMap = {};
  const monthlyMap = {};
  const appTotals = {};

  for (const tx of inRange) {
    if (tx.status === 'failed') {
      failedCount += 1;
      continue;
    }
    if (tx.status === 'pending') {
      pendingCount += 1;
      continue;
    }

    const dayKey = String(tx.date).slice(0, 10);
    const monthKey = String(tx.date).slice(0, 7);
    if (!monthlyMap[monthKey]) monthlyMap[monthKey] = { month: monthKey, received: 0, spent: 0 };

    if (tx.type === 'own_account_transfer') {
      // Count only the outgoing leg so a ₹5,000 self-transfer reports ₹5,000 (not ₹10,000)
      if (tx.direction === 'debit') {
        internalTransferTotal += tx.amount;
      }
      continue;
    }
    if (tx.type === 'loan_received') {
      loanReceivedTotal += tx.amount;
      continue;
    }
    if (tx.type === 'loan_repayment') {
      loanRepaymentTotal += tx.amount;
      totalSpent += tx.amount;
      monthlyMap[monthKey].spent += tx.amount;
      dailyMap[dayKey] = (dailyMap[dayKey] || 0) + tx.amount;
      continue;
    }
    if (tx.type === 'refund') {
      refundTotal += tx.amount;
      totalSpent = Math.max(0, totalSpent - tx.amount);
      monthlyMap[monthKey].spent = Math.max(0, monthlyMap[monthKey].spent - tx.amount);
      continue;
    }
    if (tx.type === 'cashback') {
      cashbackTotal += tx.amount;
      totalReceived += tx.amount;
      monthlyMap[monthKey].received += tx.amount;
      continue;
    }

    if (tx.direction === 'credit' || tx.type === 'money_received') {
      totalReceived += tx.amount;
      monthlyMap[monthKey].received += tx.amount;
    } else {
      totalSpent += tx.amount;
      monthlyMap[monthKey].spent += tx.amount;
      const cat = tx.category || 'Other';
      categoryTotals[cat] = (categoryTotals[cat] || 0) + tx.amount;
      dailyMap[dayKey] = (dailyMap[dayKey] || 0) + tx.amount;
      if (tx.paymentApp) {
        appTotals[tx.paymentApp] = (appTotals[tx.paymentApp] || 0) + tx.amount;
      }
    }
  }

  const netCashFlow = totalReceived - totalSpent;
  const savingsRate =
    totalReceived > 0 ? Math.round(((totalReceived - totalSpent) / totalReceived) * 100) : 0;

  const categoryBreakdown = Object.entries(categoryTotals)
    .map(([category, amount]) => ({
      category,
      amount: Math.round(amount),
      percent: totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const monthlyTrend = Object.values(monthlyMap).sort((a, b) => a.month.localeCompare(b.month));
  const dailyActivity = Object.entries(dailyMap)
    .map(([date, amount]) => ({ date, amount: Math.round(amount) }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);

  const paymentAppBreakdown = Object.entries(appTotals)
    .map(([app, amount]) => ({ app, amount: Math.round(amount) }))
    .sort((a, b) => b.amount - a.amount);

  return {
    totalReceived: Math.round(totalReceived),
    totalSpent: Math.round(totalSpent),
    netCashFlow: Math.round(netCashFlow),
    savingsRate,
    cashbackTotal: Math.round(cashbackTotal),
    refundTotal: Math.round(refundTotal),
    internalTransferTotal: Math.round(internalTransferTotal),
    loanReceivedTotal: Math.round(loanReceivedTotal),
    loanRepaymentTotal: Math.round(loanRepaymentTotal),
    pendingCount,
    failedCount,
    transactionCount: inRange.length,
    categoryBreakdown,
    monthlyTrend,
    dailyActivity,
    paymentAppBreakdown,
  };
}

export function buildDeterministicInsights({ current, previous, budgets, periodLabel }) {
  const insights = [];
  const days = Math.max(1, current.dailyActivity.length);
  const avgDaily = Math.round(current.totalSpent / days);

  if (current.totalSpent > 0) {
    insights.push({
      kind: 'observation',
      text: `During ${periodLabel}, your average daily expenditure across active spending days was ₹${avgDaily.toLocaleString('en-IN')}.`,
    });
  }

  if (previous && previous.totalSpent > 0 && current.totalSpent > 0) {
    const diffPct = Math.round(((current.totalSpent - previous.totalSpent) / previous.totalSpent) * 100);
    if (Math.abs(diffPct) >= 5) {
      insights.push({
        kind: 'observation',
        text: `Your spending is ${Math.abs(diffPct)}% ${diffPct > 0 ? 'higher' : 'lower'} compared to the previous month (₹${previous.totalSpent.toLocaleString('en-IN')}).`,
      });
    }
  }

  if (current.categoryBreakdown.length > 0) {
    const top = current.categoryBreakdown[0];
    insights.push({
      kind: 'observation',
      text: `Your top spending category in ${periodLabel} is ${top.category} at ₹${top.amount.toLocaleString('en-IN')} (${top.percent}% of total spending).`,
    });
  }

  if (current.internalTransferTotal > 0) {
    insights.push({
      kind: 'observation',
      text: `₹${current.internalTransferTotal.toLocaleString('en-IN')} in own-account transfers was automatically excluded so it is not double-counted as spending or income.`,
    });
  }

  for (const b of budgets) {
    const spent =
      b.category === 'ALL'
        ? current.totalSpent
        : current.categoryBreakdown.find((c) => c.category === b.category)?.amount || 0;
    const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
    if (pct >= 80) {
      insights.push({
        kind: 'suggestion',
        text: `${b.category === 'ALL' ? 'Monthly spending' : b.category} is at ${pct}% of your ₹${b.limit.toLocaleString('en-IN')} budget — consider pausing non-essential spends.`,
      });
    }
  }

  if (insights.length === 0) {
    insights.push({
      kind: 'observation',
      text: `Connect an account or switch to a period with transactions to see spending insights for ${periodLabel}.`,
    });
  }

  return insights;
}
