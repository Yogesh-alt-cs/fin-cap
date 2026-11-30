// Glossary, Scam Stories, Budget Presets, Sample Data

export interface GlossaryItem {
  term: string;
  definition: string;
  example: string;
  category: "Interest" | "Budgeting" | "Credit" | "Safety";
}

export const GLOSSARY_TERMS: GlossaryItem[] = [
  // --- Interest ---
  {
    term: "Simple Interest",
    definition: "Interest calculated only on the original principal amount.",
    example: "10,000 at 10% p.a. for 2 years — Interest = 2,000.",
    category: "Interest",
  },
  {
    term: "Compound Interest",
    definition: "Interest calculated on principal plus previously earned interest.",
    example: "10,000 at 10% p.a. compounded annually for 2 years grows to 12,100.",
    category: "Interest",
  },
  {
    term: "Principal",
    definition: "The original amount of money borrowed or invested.",
    example: "You deposit 50,000 in a bank. The principal is 50,000.",
    category: "Interest",
  },
  {
    term: "Interest Rate",
    definition: "The percentage at which interest is charged or paid, usually per annum (p.a.).",
    example: "A savings account offers 7% p.a. interest rate.",
    category: "Interest",
  },
  {
    term: "EMI",
    definition: "Equated Monthly Instalment — a fixed payment made each month to repay a loan.",
    example: "A 5 lakh car loan at 10% for 3 years has an EMI of approx 16,134.",
    category: "Interest",
  },
  {
    term: "FD (Fixed Deposit)",
    definition: "A savings instrument where money is locked for a fixed tenure at a guaranteed rate.",
    example: "You put 1 lakh in an FD at 7% for 1 year and get 7,000 interest.",
    category: "Interest",
  },
  {
    term: "RD (Recurring Deposit)",
    definition: "You deposit a fixed amount every month and earn interest on it.",
    example: "1,000/month RD at 7% for 12 months grows to approx 12,459.",
    category: "Interest",
  },
  {
    term: "Inflation",
    definition: "The general rise in prices over time, reducing the purchasing power of money.",
    example: "If inflation is 6%, a 100 item today costs 106 next year.",
    category: "Interest",
  },
  {
    term: "Real Rate of Return",
    definition: "Return after adjusting for inflation (Nominal Rate minus Inflation).",
    example: "FD at 7% with 5% inflation gives a real return of only about 2%.",
    category: "Interest",
  },
  {
    term: "APR",
    definition: "Annual Percentage Rate — total yearly cost of borrowing including fees.",
    example: "A loan with 12% nominal rate + 2% fees has approx 14% APR.",
    category: "Interest",
  },
  {
    term: "Rule of 72",
    definition: "Divide 72 by the interest rate to estimate how long money takes to double.",
    example: "At 8% p.a., money doubles in 72 divided by 8 = 9 years.",
    category: "Interest",
  },

  // --- Budgeting ---
  {
    term: "50/30/20 Rule",
    definition: "Budget guideline: 50% needs, 30% wants, 20% savings.",
    example: "30,000 income means 15,000 needs, 9,000 wants, 6,000 savings.",
    category: "Budgeting",
  },
  {
    term: "Emergency Fund",
    definition: "3 to 6 months of living expenses saved for unexpected events.",
    example: "If monthly expenses are 20,000, your emergency fund target is 60,000 to 1,20,000.",
    category: "Budgeting",
  },
  {
    term: "Zero-Based Budget",
    definition: "Every rupee of income is assigned a purpose so income minus expenses equals zero.",
    example: "30,000 income — allocate every rupee to categories until nothing is unassigned.",
    category: "Budgeting",
  },
  {
    term: "Pay Yourself First",
    definition: "Transfer your savings before spending on anything else.",
    example: "On payday, auto-debit 5,000 to SIP before paying any bills.",
    category: "Budgeting",
  },
  {
    term: "Net Worth",
    definition: "Total assets (what you own) minus total liabilities (what you owe).",
    example: "Assets 5L + 10L flat minus 7L loan = Net Worth 8 lakh.",
    category: "Budgeting",
  },
  {
    term: "SIP (Systematic Investment Plan)",
    definition: "Investing a fixed amount in mutual funds at regular intervals.",
    example: "2,000/month SIP in an index fund for 10 years at 12% CAGR grows to about 4.6L.",
    category: "Budgeting",
  },
  {
    term: "Opportunity Cost",
    definition: "The value of the next best alternative you give up when making a choice.",
    example: "Spending 10,000 on a gadget means losing 30,000+ if invested at 12% for 10 years.",
    category: "Budgeting",
  },
  {
    term: "Discretionary Expense",
    definition: "Non-essential spending (wants), like dining out or subscriptions.",
    example: "OTT subscriptions, restaurant meals, and weekend trips are discretionary.",
    category: "Budgeting",
  },
  {
    term: "Fixed Expense",
    definition: "Costs that remain constant each month regardless of usage.",
    example: "Rent, loan EMI, and insurance premiums are fixed expenses.",
    category: "Budgeting",
  },
  {
    term: "Variable Expense",
    definition: "Costs that change month to month based on consumption.",
    example: "Electricity bill, petrol, and groceries are variable expenses.",
    category: "Budgeting",
  },
  {
    term: "CAGR",
    definition: "Compound Annual Growth Rate — steady yearly rate an investment grows.",
    example: "Investment grew from 1L to 2L in 6 years means CAGR is about 12.2%.",
    category: "Budgeting",
  },

  // --- Credit ---
  {
    term: "CIBIL Score",
    definition: "A 3-digit credit score (300-900) reflecting your credit history. Higher is better.",
    example: "A CIBIL score of 750+ usually qualifies for lower interest rate loans.",
    category: "Credit",
  },
  {
    term: "Credit Utilisation Ratio",
    definition: "Percentage of your total credit limit currently in use. Keep it below 30%.",
    example: "Credit limit 1L, used 30,000 — utilisation = 30%.",
    category: "Credit",
  },
  {
    term: "Minimum Due",
    definition: "The smallest amount you must pay on a credit card to avoid a late fee.",
    example: "Bill: 10,000. Minimum due: 500. Paying only 500 means 36%+ interest on the rest.",
    category: "Credit",
  },
  {
    term: "Grace Period",
    definition: "Time after the billing cycle to pay your bill without interest.",
    example: "Your credit card bill is due on the 15th. Pay in full by then to avoid interest.",
    category: "Credit",
  },
  {
    term: "Hard Inquiry",
    definition: "A credit check by a lender when you apply for a loan/card — temporarily lowers score.",
    example: "Applying for 3 credit cards in 2 months causes 3 hard inquiries.",
    category: "Credit",
  },
  {
    term: "Debt-to-Income Ratio",
    definition: "Your total monthly debt payments divided by gross monthly income.",
    example: "EMI 10,000 divided by Income 40,000 = 25% DTI. Below 40% is generally healthy.",
    category: "Credit",
  },
  {
    term: "Secured Loan",
    definition: "A loan backed by an asset (collateral) which the lender can seize on default.",
    example: "Home loan and car loan are secured loans.",
    category: "Credit",
  },
  {
    term: "Unsecured Loan",
    definition: "A loan with no collateral — approved purely based on creditworthiness.",
    example: "Personal loans and credit cards are unsecured.",
    category: "Credit",
  },
  {
    term: "Prepayment Penalty",
    definition: "A fee charged when you repay a loan earlier than scheduled.",
    example: "Your loan agreement has a 2% prepayment penalty on the outstanding amount.",
    category: "Credit",
  },
  {
    term: "Moratorium",
    definition: "A temporary pause on loan repayments, often allowed during hardship.",
    example: "During COVID-19, the RBI allowed a 6-month loan moratorium.",
    category: "Credit",
  },

  // --- Safety ---
  {
    term: "Phishing",
    definition: "Fake messages or emails that trick you into revealing passwords or OTPs.",
    example: "Dear customer, your account is blocked. Click here to verify — this is phishing.",
    category: "Safety",
  },
  {
    term: "Vishing",
    definition: "Voice phishing — a scammer calls pretending to be a bank or government official.",
    example: "Caller claims to be from SBI and asks you to share your OTP to unblock your account.",
    category: "Safety",
  },
  {
    term: "Smishing",
    definition: "SMS phishing — fraudulent text messages with malicious links.",
    example: "Your KYC expires today. Update at: bit.ly/fake-link to avoid suspension.",
    category: "Safety",
  },
  {
    term: "OTP",
    definition: "One-Time Password — a temporary code sent to your phone for verification.",
    example: "Banks send a 6-digit OTP for every transaction. Never share it.",
    category: "Safety",
  },
  {
    term: "UPI PIN",
    definition: "Your secret 4 to 6 digit PIN to authorise UPI money transfers.",
    example: "You enter your UPI PIN only to SEND money, never to receive.",
    category: "Safety",
  },
  {
    term: "CVV",
    definition: "3-digit security code on the back of your debit or credit card.",
    example: "Never share your CVV with anyone over phone or SMS.",
    category: "Safety",
  },
  {
    term: "Ponzi Scheme",
    definition: "A fraud that pays existing investors using new investors money, not real profits.",
    example: "Invest 5,000 today and earn 1,000/week guaranteed — this is a classic red flag.",
    category: "Safety",
  },
  {
    term: "KYC Fraud",
    definition: "Scammers impersonate KYC executives to steal identity or bank access.",
    example: "Your Jio/Paytm KYC is pending. Share Aadhaar OTP to continue — this is fraud.",
    category: "Safety",
  },
  {
    term: "Screen Sharing Scam",
    definition: "Fraudsters ask you to install apps like AnyDesk to view or control your screen and steal banking info.",
    example: "Install this app so I can help you fix your account — hang up immediately.",
    category: "Safety",
  },
  {
    term: "1930 Helpline",
    definition: "India national cybercrime financial fraud helpline. Call immediately if scammed.",
    example: "You were tricked into sending 10,000. Call 1930 and your bank within minutes.",
    category: "Safety",
  },
  {
    term: "Collect Request",
    definition: "A UPI feature where someone requests money from you. Requires YOUR PIN to approve.",
    example: "A refund collect request is a scam — entering your PIN sends money out.",
    category: "Safety",
  },
  {
    term: "Fake Screenshot",
    definition: "Edited images showing a payment that never happened, used to defraud sellers.",
    example: "Buyer shows 500 payment screenshot, but your account received nothing.",
    category: "Safety",
  },
];

// ── Scam Stories ─────────────────────────────────────────────────────────────

export interface ScamStory {
  id: string;
  title: string;
  message: string;
  redFlags: string[];
  verdict: "SCAM" | "LEGIT";
}

export const SCAM_STORIES: ScamStory[] = [
  {
    id: "ss-1",
    title: "Fake KYC SMS",
    message: "Your Paytm KYC expires today. Update immediately at paytm-kyc-update.in to avoid account suspension.",
    redFlags: ["Unofficial domain (.in misspelled)", "False urgency", "Threat of suspension"],
    verdict: "SCAM",
  },
  {
    id: "ss-2",
    title: "Job Offer WhatsApp",
    message: "Work from home! Earn 5,000/day just by liking YouTube videos. Send 500 registration fee to start.",
    redFlags: ["Too-good income promise", "Upfront payment demanded", "No verifiable employer"],
    verdict: "SCAM",
  },
  {
    id: "ss-3",
    title: "Genuine Bank SMS",
    message: "INB: Rs.5000.00 debited from A/c XX6789 on 28-Nov VFD*AMAZON. Avl bal Rs.12,450.00. If not done by you call 1800-XXX-XXXX.",
    redFlags: [],
    verdict: "LEGIT",
  },
  {
    id: "ss-4",
    title: "Investment Ponzi",
    message: "Double your money in 30 days! Our AI trading bot gives 200% guaranteed returns. Join our WhatsApp group now.",
    redFlags: ["Guaranteed high returns", "Unrealistic timeframe", "WhatsApp-only operation"],
    verdict: "SCAM",
  },
  {
    id: "ss-5",
    title: "UPI Collect Trick",
    message: "Hi, I want to send you 1,500 for the item. Please accept this payment request and enter your UPI PIN.",
    redFlags: ["Asks you to enter PIN to receive money", "Collect request means you send money out"],
    verdict: "SCAM",
  },
  {
    id: "ss-6",
    title: "OTP Vishing Call",
    message: "[Call] Caller claims to be from SBI and says account is compromised. Asks you to share OTP to secure the account.",
    redFlags: ["Bank never asks for OTP", "Creates fear about account", "Urgency pressure"],
    verdict: "SCAM",
  },
  {
    id: "ss-7",
    title: "Genuine OTP SMS",
    message: "OTP for login to NetBanking is 847291. Valid for 10 minutes. DO NOT share this OTP with anyone. -HDFCBK",
    redFlags: [],
    verdict: "LEGIT",
  },
  {
    id: "ss-8",
    title: "Electricity Threat",
    message: "ALERT: Your electricity connection will be cut in 2 hours due to unpaid bill. Pay 499 immediately on 9876543210.",
    redFlags: ["Personal number, not official portal", "Extreme urgency", "Threat tactic"],
    verdict: "SCAM",
  },
  {
    id: "ss-9",
    title: "Lottery Winning",
    message: "Congratulations! You have won 25 lakh in the Google India Lottery. Send 2,500 processing fee to claim prize.",
    redFlags: ["Google does not run lotteries", "Upfront fee to claim prize", "Too good to be true"],
    verdict: "SCAM",
  },
  {
    id: "ss-10",
    title: "Genuine Delivery SMS",
    message: "Your Flipkart order #OD-123456789 is out for delivery. Expected by 5 PM today. Track: fkrt.it/abc123",
    redFlags: [],
    verdict: "LEGIT",
  },
];

// ── Budget Presets ─────────────────────────────────────────────────────────────

export interface BudgetPreset {
  label: string;
  income: number;
  needs: number;
  wants: number;
  savings: number;
}

export const BUDGET_PRESETS: BudgetPreset[] = [
  { label: "Fresher (25k)", income: 25000, needs: 13000, wants: 7000, savings: 5000 },
  { label: "Mid-level (50k)", income: 50000, needs: 25000, wants: 12000, savings: 13000 },
  { label: "Senior (1L)", income: 100000, needs: 45000, wants: 25000, savings: 30000 },
  { label: "Family (60k)", income: 60000, needs: 35000, wants: 10000, savings: 15000 },
];

// ── Sample Fake Message ────────────────────────────────────────────────────────

export const SAMPLE_FAKE_MESSAGE =
  "Dear customer, your SBI account will be blocked in 24 hours due to incomplete KYC. Update immediately at sbi-kyc-update.com or call 9876543210 to avoid account suspension.";
