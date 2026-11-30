import { maskAccountNumber } from './db.mjs';

/**
 * Provider registry representing RBI-licensed Account Aggregator (AA)
 * and authorized bank data providers.
 * Payment apps (Google Pay, PhonePe, Paytm, BHIM) are attributed only when
 * transaction metadata/UPI rail handles identify them.
 */
export const SUPPORTED_PROVIDERS = [
  {
    id: 'demo_aa_hdfc',
    name: 'HDFC Bank (via AA)',
    shortCode: 'HDFC',
    connectionMethod: 'Account Aggregator (Sahamati AA)',
    supportedApps: ['Google Pay', 'PhonePe', 'Paytm', 'BHIM'],
    color: '#155e75',
  },
  {
    id: 'demo_aa_sbi',
    name: 'State Bank of India (via AA)',
    shortCode: 'SBI',
    connectionMethod: 'Account Aggregator (Sahamati AA)',
    supportedApps: ['BHIM', 'Google Pay', 'PhonePe'],
    color: '#1d4ed8',
  },
  {
    id: 'demo_aa_icici',
    name: 'ICICI Bank (via AA)',
    shortCode: 'ICICI',
    connectionMethod: 'Account Aggregator (Sahamati AA)',
    supportedApps: ['Google Pay', 'Paytm', 'PhonePe'],
    color: '#b45309',
  },
  {
    id: 'demo_aa_axis',
    name: 'Axis Bank (via AA)',
    shortCode: 'AXIS',
    connectionMethod: 'Account Aggregator (Sahamati AA)',
    supportedApps: ['Google Pay', 'PhonePe', 'BHIM'],
    color: '#9f1239',
  },
  {
    id: 'demo_upi_gpay',
    name: 'Google Pay (GPay)',
    shortCode: 'GPAY',
    connectionMethod: 'UPI Linked Bank Rail (AA / Demo)',
    supportedApps: ['Google Pay'],
    color: '#1a73e8',
  },
  {
    id: 'demo_upi_phonepe',
    name: 'PhonePe',
    shortCode: 'PHPE',
    connectionMethod: 'UPI Linked Bank Rail (AA / Demo)',
    supportedApps: ['PhonePe'],
    color: '#5f259f',
  },
  {
    id: 'demo_upi_paytm',
    name: 'Paytm UPI',
    shortCode: 'PYTM',
    connectionMethod: 'UPI Linked Bank Rail (AA / Demo)',
    supportedApps: ['Paytm'],
    color: '#00baf2',
  },
  {
    id: 'demo_upi_bhim',
    name: 'BHIM UPI',
    shortCode: 'BHIM',
    connectionMethod: 'NPCI BHIM Rail (AA / Demo)',
    supportedApps: ['BHIM'],
    color: '#e65100',
  },
];

function daysAgoIso(days, hour = 12, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

/**
 * Demo Provider Adapter:
 * Implements the same conceptual interface as a real AA provider:
 * connect(), authorize(), fetchAccounts(), fetchTransactions(),
 * refreshConsent(), revokeConsent(), disconnect().
 */
export const MockDemoProviderAdapter = {
  mode: 'demo',

  async connect(providerId) {
    const provider = SUPPORTED_PROVIDERS.find((p) => p.id === providerId);
    if (!provider) {
      const err = new Error('Unsupported financial provider.');
      err.status = 400;
      throw err;
    }
    return {
      sessionId: `demo-sess-${Date.now()}`,
      provider,
      consentHandle: `AA-DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    };
  },

  async authorize({ sessionId, providerId }) {
    return {
      authorized: true,
      sessionId,
      providerId,
      consentId: `CONSENT-${Date.now()}`,
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    };
  },

  async fetchAccounts(providerId) {
    const bankShort = providerId.replace('demo_aa_', '').toUpperCase();
    if (providerId === 'demo_aa_hdfc') {
      if (providerId === 'demo_upi_gpay') {
      return [
        {
          externalAccountId: 'gpay-upi-4821',
          institutionName: 'Google Pay (HDFC XXXX 4821)',
          accountType: 'UPI App Handle',
          maskedNumber: 'okhdfcbank · 4821',
          balance: 42850,
          currency: 'INR',
        },
      ];
    }
    if (providerId === 'demo_upi_phonepe') {
      return [
        {
          externalAccountId: 'phonepe-upi-7319',
          institutionName: 'PhonePe (SBI XXXX 7319)',
          accountType: 'UPI App Handle',
          maskedNumber: 'ybl · 7319',
          balance: 28400,
          currency: 'INR',
        },
      ];
    }
    if (providerId === 'demo_upi_paytm') {
      return [
        {
          externalAccountId: 'paytm-upi-3310',
          institutionName: 'Paytm UPI (Axis XXXX 3310)',
          accountType: 'UPI App Handle',
          maskedNumber: 'paytm · 3310',
          balance: 19200,
          currency: 'INR',
        },
      ];
    }
    if (providerId === 'demo_upi_bhim') {
      return [
        {
          externalAccountId: 'bhim-upi-5502',
          institutionName: 'BHIM UPI (SBI XXXX 5502)',
          accountType: 'UPI App Handle',
          maskedNumber: 'upi · 5502',
          balance: 15600,
          currency: 'INR',
        },
      ];
    }
    return [
        {
          externalAccountId: 'hdfc-sav-4821',
          institutionName: 'HDFC Bank',
          accountType: 'Savings Account',
          maskedNumber: maskAccountNumber('4821'),
          balance: 42850,
          currency: 'INR',
        },
        {
          externalAccountId: 'hdfc-cc-9014',
          institutionName: 'HDFC Bank',
          accountType: 'Credit Card',
          maskedNumber: maskAccountNumber('9014'),
          balance: -6420,
          currency: 'INR',
        },
      ];
    }
    if (providerId === 'demo_aa_sbi') {
      if (providerId === 'demo_upi_gpay') {
      return [
        {
          externalAccountId: 'gpay-upi-4821',
          institutionName: 'Google Pay (HDFC XXXX 4821)',
          accountType: 'UPI App Handle',
          maskedNumber: 'okhdfcbank · 4821',
          balance: 42850,
          currency: 'INR',
        },
      ];
    }
    if (providerId === 'demo_upi_phonepe') {
      return [
        {
          externalAccountId: 'phonepe-upi-7319',
          institutionName: 'PhonePe (SBI XXXX 7319)',
          accountType: 'UPI App Handle',
          maskedNumber: 'ybl · 7319',
          balance: 28400,
          currency: 'INR',
        },
      ];
    }
    if (providerId === 'demo_upi_paytm') {
      return [
        {
          externalAccountId: 'paytm-upi-3310',
          institutionName: 'Paytm UPI (Axis XXXX 3310)',
          accountType: 'UPI App Handle',
          maskedNumber: 'paytm · 3310',
          balance: 19200,
          currency: 'INR',
        },
      ];
    }
    if (providerId === 'demo_upi_bhim') {
      return [
        {
          externalAccountId: 'bhim-upi-5502',
          institutionName: 'BHIM UPI (SBI XXXX 5502)',
          accountType: 'UPI App Handle',
          maskedNumber: 'upi · 5502',
          balance: 15600,
          currency: 'INR',
        },
      ];
    }
    return [
        {
          externalAccountId: 'sbi-sav-7319',
          institutionName: 'State Bank of India',
          accountType: 'Savings Account',
          maskedNumber: maskAccountNumber('7319'),
          balance: 28400,
          currency: 'INR',
        },
      ];
    }
    if (providerId === 'demo_upi_gpay') {
      return [
        {
          externalAccountId: 'gpay-upi-4821',
          institutionName: 'Google Pay (HDFC XXXX 4821)',
          accountType: 'UPI App Handle',
          maskedNumber: 'okhdfcbank · 4821',
          balance: 42850,
          currency: 'INR',
        },
      ];
    }
    if (providerId === 'demo_upi_phonepe') {
      return [
        {
          externalAccountId: 'phonepe-upi-7319',
          institutionName: 'PhonePe (SBI XXXX 7319)',
          accountType: 'UPI App Handle',
          maskedNumber: 'ybl · 7319',
          balance: 28400,
          currency: 'INR',
        },
      ];
    }
    if (providerId === 'demo_upi_paytm') {
      return [
        {
          externalAccountId: 'paytm-upi-3310',
          institutionName: 'Paytm UPI (Axis XXXX 3310)',
          accountType: 'UPI App Handle',
          maskedNumber: 'paytm · 3310',
          balance: 19200,
          currency: 'INR',
        },
      ];
    }
    if (providerId === 'demo_upi_bhim') {
      return [
        {
          externalAccountId: 'bhim-upi-5502',
          institutionName: 'BHIM UPI (SBI XXXX 5502)',
          accountType: 'UPI App Handle',
          maskedNumber: 'upi · 5502',
          balance: 15600,
          currency: 'INR',
        },
      ];
    }
    return [
      {
        externalAccountId: `${bankShort.toLowerCase()}-sav-3310`,
        institutionName: `${bankShort} Bank`,
        accountType: 'Savings Account',
        maskedNumber: maskAccountNumber('3310'),
        balance: 19200,
        currency: 'INR',
      },
    ];
  },

  async fetchTransactions({ providerId, selectedAccounts }) {
    const records = [];
    for (const acc of selectedAccounts) {
      if (providerId === 'demo_aa_hdfc' && acc.externalAccountId === 'hdfc-sav-4821') {
        records.push(
          {
            accountId: acc.id,
            externalRef: 'HDFC-UPI-1001',
            description: 'Monthly Stipend / Salary Credit',
            merchant: 'TechCorp India Pvt Ltd',
            amount: 32000,
            direction: 'credit',
            type: 'money_received',
            date: daysAgoIso(18, 10, 15),
            paymentChannel: 'NEFT',
            paymentApp: null,
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'HDFC-UPI-1002',
            description: 'UPI/Swiggy Order #4421',
            merchant: 'Swiggy',
            amount: 420,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(1, 20, 10),
            paymentChannel: 'UPI',
            paymentApp: 'Google Pay',
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'HDFC-UPI-1003',
            description: 'UPI/Metro Card Recharge',
            merchant: 'Namma Metro',
            amount: 300,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(2, 9, 5),
            paymentChannel: 'UPI',
            paymentApp: 'PhonePe',
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'HDFC-UPI-1004',
            description: 'UPI/House Rent Transfer',
            merchant: 'Ramesh Landlord',
            amount: 9500,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(5, 11, 30),
            paymentChannel: 'UPI',
            paymentApp: 'Google Pay',
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'HDFC-UPI-1005',
            description: 'Own Account Transfer to SBI 7319',
            merchant: 'Self Transfer',
            amount: 5000,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(4, 15, 0),
            paymentChannel: 'IMPS',
            paymentApp: null,
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'HDFC-UPI-1006',
            description: 'UPI/Jio Fiber Monthly Bill',
            merchant: 'JioFiber',
            amount: 825,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(7, 14, 20),
            paymentChannel: 'UPI',
            paymentApp: 'Paytm',
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'HDFC-UPI-0998',
            description: 'UPI/Amazon India Headphones Order',
            merchant: 'Amazon India',
            amount: 1299,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(8, 13, 15),
            paymentChannel: 'UPI',
            paymentApp: 'Google Pay',
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'HDFC-UPI-1007',
            description: 'Refund - Cancelled Amazon Order',
            merchant: 'Amazon India',
            amount: 1299,
            direction: 'credit',
            type: 'refund',
            originalTxRef: 'HDFC-UPI-0998',
            date: daysAgoIso(6, 16, 40),
            paymentChannel: 'UPI',
            paymentApp: 'Google Pay',
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'HDFC-UPI-1008',
            description: 'UPI Cashback Reward',
            merchant: 'BHIM Cashback',
            amount: 75,
            direction: 'credit',
            type: 'cashback',
            date: daysAgoIso(3, 18, 0),
            paymentChannel: 'UPI',
            paymentApp: 'BHIM',
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'HDFC-UPI-1009',
            description: 'UPI/Apollo Pharmacy',
            merchant: 'Apollo Pharmacy',
            amount: 640,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(8, 17, 15),
            paymentChannel: 'UPI',
            paymentApp: 'PhonePe',
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'HDFC-UPI-1010',
            description: 'UPI/Local Kirana Store',
            merchant: 'Sri Lakshmi Traders',
            amount: 550,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(2, 19, 10),
            paymentChannel: 'UPI',
            paymentApp: 'Paytm',
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'HDFC-UPI-1011',
            description: 'Failed UPI/BookMyShow',
            merchant: 'BookMyShow',
            amount: 480,
            direction: 'debit',
            type: 'failed',
            date: daysAgoIso(3, 21, 0),
            paymentChannel: 'UPI',
            paymentApp: 'Google Pay',
            status: 'failed',
          },
          {
            accountId: acc.id,
            externalRef: 'HDFC-UPI-1012',
            description: 'UPI/Swiggy Last Month',
            merchant: 'Swiggy',
            amount: 1450,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(35, 20, 0),
            paymentChannel: 'UPI',
            paymentApp: 'Google Pay',
            status: 'completed',
          },
        );
      } else if (providerId === 'demo_aa_hdfc' && acc.externalAccountId === 'hdfc-cc-9014') {
        records.push(
          {
            accountId: acc.id,
            externalRef: 'HDFC-CC-3001',
            description: 'Card/Flipkart Electronics',
            merchant: 'Flipkart',
            amount: 2499,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(3, 15, 20),
            paymentChannel: 'CARD',
            paymentApp: null,
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'HDFC-CC-3002',
            description: 'Card/BookMyShow Movie Tickets',
            merchant: 'BookMyShow',
            amount: 620,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(5, 19, 45),
            paymentChannel: 'CARD',
            paymentApp: null,
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'HDFC-CC-3003',
            description: 'Card/Uber Airport Ride',
            merchant: 'Uber India',
            amount: 480,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(1, 8, 30),
            paymentChannel: 'CARD',
            paymentApp: null,
            status: 'completed',
          },
        );
      } else if (providerId === 'demo_aa_sbi' && acc.externalAccountId === 'sbi-sav-7319') {
        records.push(
          {
            accountId: acc.id,
            externalRef: 'SBI-IMPS-2001',
            description: 'Own Account Transfer from HDFC 4821',
            merchant: 'Self Transfer',
            amount: 5000,
            direction: 'credit',
            type: 'money_received',
            date: daysAgoIso(4, 15, 2),
            paymentChannel: 'IMPS',
            paymentApp: null,
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'SBI-UPI-2002',
            description: 'UPI/Udemy Course',
            merchant: 'Udemy India',
            amount: 499,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(9, 12, 0),
            paymentChannel: 'UPI',
            paymentApp: 'BHIM',
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'SBI-UPI-2003',
            description: 'UPI/Zomato Dinner',
            merchant: 'Zomato',
            amount: 360,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(1, 21, 30),
            paymentChannel: 'UPI',
            paymentApp: 'PhonePe',
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: 'SBI-UPI-2004',
            description: 'UPI/Electricity Bill BESCOM',
            merchant: 'BESCOM',
            amount: 1120,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(11, 10, 45),
            paymentChannel: 'UPI',
            paymentApp: 'Google Pay',
            status: 'completed',
          },
        );
      } else if (providerId.startsWith('demo_upi_')) {
        const appMap = {
          demo_upi_gpay: 'Google Pay',
          demo_upi_phonepe: 'PhonePe',
          demo_upi_paytm: 'Paytm',
          demo_upi_bhim: 'BHIM',
        };
        const appName = appMap[providerId] || 'Google Pay';
        records.push(
          {
            accountId: acc.id,
            externalRef: `${providerId}-TX-101`,
            description: `${appName}/Chai & Snacks`,
            merchant: 'Third Wave Coffee',
            amount: 240,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(1, 16, 15),
            paymentChannel: 'UPI',
            paymentApp: appName,
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: `${providerId}-TX-102`,
            description: `${appName}/Split Dinner Received`,
            merchant: 'Aarav Sharma',
            amount: 850,
            direction: 'credit',
            type: 'money_received',
            date: daysAgoIso(2, 21, 5),
            paymentChannel: 'UPI',
            paymentApp: appName,
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: `${providerId}-TX-103`,
            description: `${appName}/Zepto Groceries`,
            merchant: 'Zepto',
            amount: 520,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(4, 11, 45),
            paymentChannel: 'UPI',
            paymentApp: appName,
            status: 'completed',
          },
        );
      } else {
        records.push(
          {
            accountId: acc.id,
            externalRef: `${acc.externalAccountId}-TX-1`,
            description: 'UPI/Blinkit Groceries',
            merchant: 'Blinkit',
            amount: 680,
            direction: 'debit',
            type: 'money_sent',
            date: daysAgoIso(2, 11, 10),
            paymentChannel: 'UPI',
            paymentApp: 'Google Pay',
            status: 'completed',
          },
          {
            accountId: acc.id,
            externalRef: `${acc.externalAccountId}-TX-2`,
            description: 'Freelance Design Payout',
            merchant: 'Studio Pixel',
            amount: 8500,
            direction: 'credit',
            type: 'money_received',
            date: daysAgoIso(10, 14, 0),
            paymentChannel: 'IMPS',
            paymentApp: null,
            status: 'completed',
          },
        );
      }
    }
    return records;
  },

  async refreshConsent(consent) {
    return {
      ...consent,
      status: 'active',
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
      refreshedAt: new Date().toISOString(),
    };
  },

  async revokeConsent(consent) {
    return {
      ...consent,
      status: 'revoked',
      revokedAt: new Date().toISOString(),
    };
  },

  async disconnect(connectionId) {
    return { disconnected: true, connectionId };
  },
};

const DEMO_LIVE_EVENTS = [
  { merchant: 'Swiggy Instamart', description: 'UPI/Quick Grocery Order', amount: 315, direction: 'debit', type: 'money_sent', channel: 'UPI' },
  { merchant: 'Uber Auto', description: 'UPI/Morning Commute', amount: 145, direction: 'debit', type: 'money_sent', channel: 'UPI' },
  { merchant: 'Zomato', description: 'UPI/Lunch Order', amount: 280, direction: 'debit', type: 'money_sent', channel: 'UPI' },
  { merchant: 'Neha Verma', description: 'UPI/Shared Cab Split Received', amount: 220, direction: 'credit', type: 'money_received', channel: 'UPI' },
  { merchant: 'Airtel Prepaid', description: 'UPI/Mobile Recharge', amount: 299, direction: 'debit', type: 'money_sent', channel: 'UPI' },
];

export function generateDemoLiveTransaction({ account, providerId }) {
  const sample = DEMO_LIVE_EVENTS[Math.floor(Math.random() * DEMO_LIVE_EVENTS.length)];
  const appByProvider = {
    demo_upi_gpay: 'Google Pay',
    demo_upi_phonepe: 'PhonePe',
    demo_upi_paytm: 'Paytm',
    demo_upi_bhim: 'BHIM',
  };
  const fallbackApps = ['Google Pay', 'PhonePe', 'Paytm', 'BHIM'];
  const paymentApp =
    appByProvider[providerId] ||
    (account.accountType === 'Credit Card'
      ? null
      : fallbackApps[Math.floor(Math.random() * fallbackApps.length)]);

  return {
    accountId: account.id,
    externalRef: `LIVE-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    description: paymentApp ? `${paymentApp}/${sample.description}` : sample.description,
    merchant: sample.merchant,
    amount: sample.amount,
    direction: sample.direction,
    type: sample.type,
    date: new Date().toISOString(),
    paymentChannel: account.accountType === 'Credit Card' ? 'CARD' : sample.channel,
    paymentApp,
    status: 'completed',
  };
}

export function getActiveProviderAdapter() {
  const hasRealAA = Boolean(
    process.env.AA_CLIENT_ID && process.env.AA_CLIENT_SECRET && process.env.AA_BASE_URL,
  );
  if (hasRealAA) {
    // Real AA integration would live here; never silently fall back to fake data.
    return {
      mode: 'real',
      adapter: null,
      error: 'Real Account Aggregator adapter requires live Sahamati/AA FIP onboarding.',
    };
  }
  return { mode: 'demo', adapter: MockDemoProviderAdapter, error: null };
}
