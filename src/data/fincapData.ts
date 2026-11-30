export type ModuleId = 'interest' | 'budgeting' | 'credit' | 'safety' | 'banking' | 'investing';

export const LEARNING_LEVELS = [
  { id: 'Level 1 · Starter', short: 'L1 · Starter', desc: 'Simple words & everyday ₹ examples' },
  { id: 'Level 2 · Elementary', short: 'L2 · Elementary', desc: 'Core terms & basic ₹ math' },
  { id: 'Level 3 · Intermediate', short: 'L3 · Intermediate', desc: 'Real scenarios & comparisons' },
  { id: 'Level 4 · Advanced', short: 'L4 · Advanced', desc: 'Deeper formulas, traps & RBI rules' },
  { id: 'Level 5 · Pro', short: 'L5 · Pro', desc: 'Tricky edge cases & mastery' },
] as const;

export type LearningLevel = (typeof LEARNING_LEVELS)[number]['id'];

export function normalizeLearningLevel(raw?: string): LearningLevel {
  if (LEARNING_LEVELS.some((l) => l.id === raw)) return raw as LearningLevel;
  if (raw === 'Some knowledge') return 'Level 3 · Intermediate';
  return 'Level 1 · Starter';
}

export interface QuizAttempt {
  id: string;
  moduleId: ModuleId;
  scorePercent: number;
  correctCount?: number;
  totalQuestions?: number;
  isAiGenerated?: boolean;
  level: LearningLevel;
  passed: boolean;
  timestamp: string;
}

export interface Lesson {
  id: string;
  title: string;
  duration: string;
  summary: string;
  body: string[];
  example: string;
  keyTakeaways?: string[];
  howToUse?: string;
  tryItHint: string;
  checkQuestion: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  terms: string[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  type: 'concept' | 'scenario';
}

export interface StudyResource {
  title: string;
  source: string;
  url: string;
  description: string;
}

export interface TopicModule {
  id: ModuleId;
  code: string;
  title: string;
  subtitle: string;
  badgeName: string;
  badgeCode: string;
  accentToken: string;
  studyResources?: StudyResource[];
  lessons: Lesson[];
  quiz: QuizQuestion[];
}

export const MODULES: TopicModule[] = [
  {
    id: 'interest',
    code: 'MOD // 01',
    title: 'Interest',
    subtitle: 'How money grows when saved and costs extra when borrowed.',
    badgeName: 'Interest Starter',
    badgeCode: 'BDG-01',
    accentToken: 'var(--trust-blue)',
    studyResources: [
      {
        title: 'Compound Interest (Wikipedia)',
        source: 'en.wikipedia.org',
        url: 'https://en.wikipedia.org/wiki/Compound_interest',
        description: 'How interest-on-interest grows savings exponentially over time.',
      },
      {
        title: 'Rule of 72 (Wikipedia)',
        source: 'en.wikipedia.org',
        url: 'https://en.wikipedia.org/wiki/Rule_of_72',
        description: 'Mental math shortcut to estimate how many years it takes money to double.',
      },
    ],
    lessons: [
      {
        id: 'int-1',
        title: 'What is interest?',
        duration: '2 min',
        summary: 'The price of borrowing money, or the reward for saving it.',
        body: [
          'When you borrow ₹1,000 from a bank, you pay back ₹1,000 plus an extra fee. That extra fee is called interest.',
          'When you put ₹1,000 in a savings account or fixed deposit, the bank pays you a small reward for keeping your money there. That is also interest.',
        ],
        example:
          'If you keep ₹5,000 in a savings account earning 4% per year, after 1 year you earn ₹200 as interest without doing extra work.',
        tryItHint: 'Move the Interest Calculator slider to ₹5,000 at 4% for 1 year.',
        checkQuestion: {
          question: 'When you put money in a bank savings account, who pays the interest?',
          options: ['You pay the bank', 'The bank pays you', 'No one pays anything'],
          correctIndex: 1,
          explanation: 'The bank uses deposits safely and rewards you with interest.',
        },
        terms: ['Principal', 'Interest', 'Savings Account'],
      },
      {
        id: 'int-2',
        title: 'Simple vs Compound Interest',
        duration: '2 min',
        summary: 'Why earning interest on past interest makes money snowball.',
        body: [
          'Simple interest is calculated only on your original amount (the principal). So every year you earn the exact same rupee amount.',
          'Compound interest adds your earned interest back into the pot. Next year, you earn interest on both the original money and the past interest.',
        ],
        example:
          'On ₹10,000 at 10% for 3 years: Simple interest gives ₹3,000 extra (₹13,000 total). Compound interest gives ₹3,310 extra (₹13,310 total).',
        tryItHint: 'Compare the two lines in the Interest Calculator over 5–10 years.',
        checkQuestion: {
          question: 'Which grows faster over 5 years at the same rate?',
          options: ['Simple interest', 'Compound interest', 'Both are identical'],
          correctIndex: 1,
          explanation: 'Compound interest grows faster because interest earns its own interest.',
        },
        terms: ['Simple Interest', 'Compound Interest', 'Principal'],
      },
      {
        id: 'int-3',
        title: 'Savings vs Loan Rates',
        duration: '2 min',
        summary: 'Why loan interest is higher than savings interest.',
        body: [
          'Savings accounts usually pay 3% to 7% per year. Personal loans and credit cards charge 12% to 40% per year.',
          'Because borrowing costs much more than saving earns, paying off expensive debt first saves you more money.',
        ],
        example:
          'Paying off a ₹10,000 credit card balance charging 36% a year saves ₹3,600 a year — way more than earning ₹400 in savings.',
        tryItHint: 'Check the EMI calculator at 12% vs 24% to see the interest jump.',
        checkQuestion: {
          question: 'Which usually has a higher interest rate?',
          options: ['A bank savings account', 'A credit card unpaid balance', 'Both are 4%'],
          correctIndex: 1,
          explanation: 'Unpaid credit card balances carry very high interest compared to savings.',
        },
        terms: ['APR', 'Credit Card', 'Principal'],
      },
      {
        id: 'int-4',
        title: 'The Rule of 72',
        duration: '2 min',
        summary: 'A quick mental trick to estimate when money doubles.',
        body: [
          'Divide 72 by the annual interest rate to estimate how many years it takes for money to double with compounding.',
          'Formula: Simple Interest = (P × R × T) ÷ 100. Compound Interest uses A = P(1 + r/n)^(nt).',
        ],
        example:
          'At 8% per year, 72 ÷ 8 = 9 years. So ₹5,000 becomes roughly ₹10,000 in 9 years.',
        keyTakeaways: [
          'Rule of 72 works best for compound interest between 4% and 12% per year.',
          'The same math works against you on high-interest debt: at 36% APR, unpaid debt doubles in just 2 years.',
        ],
        howToUse: 'Whenever you see a Fixed Deposit or loan rate, divide 72 by that rate in your head to see how fast it doubles.',
        tryItHint: 'Test ₹10,000 at 8% for 9 years in the Interest Calculator.',
        checkQuestion: {
          question: 'Using the Rule of 72, how long does money take to double at 6% per year?',
          options: ['6 years', '12 years', '18 years'],
          correctIndex: 1,
          explanation: '72 ÷ 6 = 12 years.',
        },
        terms: ['Rule of 72', 'Compounding Frequency', 'Tenure'],
      },
      {
        id: 'int-5',
        title: 'Bank Safety & DICGC ₹5 Lakh Cover',
        duration: '2 min',
        summary: 'Your savings and FDs in scheduled Indian banks are insured up to ₹5 lakh per bank.',
        body: [
          'In India, the Deposit Insurance and Credit Guarantee Corporation (DICGC)—a wholly-owned subsidiary of the RBI—insures deposits up to ₹5,00,000 per depositor, per bank.',
          'This ₹5 lakh limit covers both your principal and accrued interest combined across Savings Accounts, Fixed Deposits (FDs), Recurring Deposits (RDs), and Current Accounts in the same bank.',
        ],
        example:
          'If you have ₹3 lakh in an FD and ₹2.5 lakh in a Savings Account at the same bank (₹5.5 lakh total), ₹5 lakh is insured by DICGC. Splitting deposits across two different banks gives ₹5 lakh cover at each bank.',
        keyTakeaways: [
          'Limit is ₹5,00,000 per depositor per bank (principal + interest combined).',
          'Covers commercial banks, Small Finance Banks, Payment Banks, RRBs, and insured cooperative banks.',
          'Under RBI rules, DICGC settles insured claims within 90 days if a bank is placed under restrictions.',
        ],
        howToUse: 'Keep emergency savings in RBI-regulated banks, and if your total savings exceed ₹5 lakh, spread them across more than one bank.',
        tryItHint: 'Use the Interest Calculator to compare a 1-year FD vs a 3-year FD.',
        checkQuestion: {
          question: 'What is the maximum DICGC deposit insurance cover per depositor, per bank in India?',
          options: ['₹1 lakh', '₹5 lakh (principal + interest)', '₹10 lakh'],
          correctIndex: 1,
          explanation: 'DICGC insures up to ₹5,00,000 per depositor per bank, including both principal and accrued interest.',
        },
        terms: ['Principal', 'Compound Interest', 'Tenure'],
      },
    ],
    quiz: [
      {
        id: 'iq-1',
        type: 'concept',
        question: 'What is "principal" in a loan or savings account?',
        options: [
          'The bank manager',
          'The original amount borrowed or saved',
          'The monthly penalty fee',
        ],
        correctIndex: 1,
        explanation: 'Principal is the starting amount before interest is added.',
      },
      {
        id: 'iq-2',
        type: 'concept',
        question: 'Why does compound interest beat simple interest over many years?',
        options: [
          'You earn interest on your previous interest too',
          'Banks double the rate every month',
          'Simple interest subtracts principal',
        ],
        correctIndex: 0,
        explanation: 'Compounding adds prior interest to the base each cycle.',
      },
      {
        id: 'iq-3',
        type: 'scenario',
        question: 'Riya puts ₹10,000 at 10% simple interest for 2 years. How much interest does she earn?',
        options: ['₹1,000', '₹2,000', '₹2,100'],
        correctIndex: 1,
        explanation: 'Simple Interest = 10,000 × 10 × 2 ÷ 100 = ₹2,000.',
      },
      {
        id: 'iq-4',
        type: 'concept',
        question: 'Using the Rule of 72 at 9% annual compound interest, when does ₹5,000 roughly double?',
        options: ['8 years', '9 years', '12 years'],
        correctIndex: 0,
        explanation: '72 ÷ 9 = 8 years.',
      },
      {
        id: 'iq-5',
        type: 'scenario',
        question: 'You have ₹5,000 spare cash and also owe ₹5,000 at 24% loan interest. What saves more money?',
        options: [
          'Keep ₹5,000 in a 4% savings account and ignore the loan',
          'Pay off the 24% loan first',
          'Both give the exact same result',
        ],
        correctIndex: 1,
        explanation: 'Avoiding 24% interest saves far more than earning 4%.',
      },
    ],
  },
  {
    id: 'budgeting',
    code: 'MOD // 02',
    title: 'Budgeting',
    subtitle: 'Plan monthly money with the 50/30/20 rule and plug silent leaks.',
    badgeName: 'Budget Boss',
    badgeCode: 'BDG-02',
    accentToken: 'var(--safe-color)',
    studyResources: [
      {
        title: 'Personal Budget (Wikipedia)',
        source: 'en.wikipedia.org',
        url: 'https://en.wikipedia.org/wiki/Personal_budget',
        description: 'How to track income, plan monthly expenses, and follow the 50/30/20 rule.',
      },
      {
        title: 'Emergency Fund (Wikipedia)',
        source: 'en.wikipedia.org',
        url: 'https://en.wikipedia.org/wiki/Emergency_fund',
        description: 'Why keeping 3–6 months of liquid savings protects you from surprise expenses.',
      },
    ],
    lessons: [
      {
        id: 'bud-1',
        title: 'Needs, Wants, and Savings',
        duration: '2 min',
        summary: 'Sort every rupee into must-haves, nice-to-haves, and future-you.',
        body: [
          'Needs are essentials you cannot skip: rent, basic groceries, electricity, college transport, or phone recharge for work.',
          'Wants are extras that make life fun: eating out, OTT subscriptions, new sneakers, or impulse online deals.',
        ],
        example:
          'A ₹199 mobile plan for classes is a Need. Buying ₹450 iced coffee three times a week is a Want.',
        tryItHint: 'Open the Budget Planner and load the Student ₹8,000/month profile.',
        checkQuestion: {
          question: 'Which of these is usually a "Want" rather than a "Need"?',
          options: ['Monthly bus pass to college', 'Basic groceries', 'Weekend food-delivery treats'],
          correctIndex: 2,
          explanation: 'Food delivery treats are enjoyable extras, so they belong under Wants.',
        },
        terms: ['Needs', 'Wants', 'Budget'],
      },
      {
        id: 'bud-2',
        title: 'The 50 / 30 / 20 Guideline',
        duration: '2 min',
        summary: 'A simple rule of thumb: 50% Needs, 30% Wants, 20% Savings.',
        body: [
          'The 50/30/20 rule is a starting guide, not a strict law. For a ₹30,000 first salary, that means ₹15,000 for Needs, ₹9,000 for Wants, and ₹6,000 for Savings.',
          'If your rent in a big city is higher (say 60% Needs), adjust Wants down to 20% so Savings stays intact.',
        ],
        example:
          'Student Aarav gets ₹8,000/month. Even saving ₹800–₹1,200 builds the habit early.',
        tryItHint: 'Adjust the sliders in the Budget Planner to match 50/30/20.',
        checkQuestion: {
          question: 'In a 50/30/20 budget on ₹10,000, how much goes to Savings?',
          options: ['₹5,000', '₹3,000', '₹2,000'],
          correctIndex: 2,
          explanation: '20% of ₹10,000 is ₹2,000.',
        },
        terms: ['50/30/20 Rule', 'Savings Rate', 'Disposable Income'],
      },
      {
        id: 'bud-3',
        title: 'Spotting Money Leaks',
        duration: '2 min',
        summary: 'Small daily UPI taps add up silently by the 20th of the month.',
        body: [
          'UPI makes paying effortless, which makes small ₹80 snacks and unused ₹199 subscriptions easy to forget.',
          'Check your transaction history once a week and cancel subscriptions you have not opened in 30 days.',
        ],
        example:
          'Three unused apps at ₹199/month + ₹60 daily snacks = ₹2,397/month — almost 30% of a ₹8,000 student allowance!',
        tryItHint: 'Try lowering the Subscriptions & Fun sliders in the Budget Planner.',
        checkQuestion: {
          question: 'What is the easiest way to spot a "money leak"?',
          options: [
            'Never check bank statements',
            'Review weekly small UPI spends and active subscriptions',
            'Take out a loan',
          ],
          correctIndex: 1,
          explanation: 'Reviewing small weekly UPI spends reveals silent leaks quickly.',
        },
        terms: ['Money Leak', 'Subscription Trap', 'UPI'],
      },
      {
        id: 'bud-4',
        title: 'Emergency Fund Basics',
        duration: '2 min',
        summary: 'Keep 3 to 6 months of basic expenses aside for surprises.',
        body: [
          'A broken phone screen, sudden travel home, or medical bill happens to everyone eventually.',
          'Building a small buffer first (even ₹5,000, then 3 months of Needs) stops you from borrowing at high interest.',
        ],
        example:
          'If your basic monthly Needs are ₹6,000, a starter 3-month emergency buffer target is ₹18,000 built slowly over time.',
        keyTakeaways: [
          'Keep your emergency fund liquid (a separate Savings Account or sweep-in FD) so you can withdraw in minutes without penalties.',
          'Never lock your emergency fund in risky assets or long lock-in schemes.',
        ],
        howToUse: 'Open or designate one separate bank account solely for emergencies and move a fixed amount on the 1st of every month.',
        tryItHint: 'Set a dummy monthly savings amount in the Budget Planner.',
        checkQuestion: {
          question: 'Why is an emergency fund helpful?',
          options: [
            'It helps you handle surprise expenses without high-interest borrowing',
            'It doubles your credit limit overnight',
            'It is only for buying festival gifts',
          ],
          correctIndex: 0,
          explanation: 'An emergency fund prevents panic borrowing during unexpected events.',
        },
        terms: ['Emergency Fund', 'Pay Yourself First', 'Buffer'],
      },
      {
        id: 'bud-5',
        title: 'UPI AutoPay & Subscription Hygiene',
        duration: '2 min',
        summary: 'Audit recurring UPI mandates monthly so silent debits do not drain your savings.',
        body: [
          'Free trials, OTT apps, cloud storage, and food-delivery memberships often set up UPI AutoPay mandates that renew automatically every month.',
          'Because each debit is small (₹99–₹499), it is easy to miss them until your account balance runs low before month-end.',
        ],
        example:
          'Cancelling 3 unused ₹199 subscriptions saves ₹597/month — that is ₹7,164/year redirected straight into your emergency buffer.',
        keyTakeaways: [
          'Check the "AutoPay / Mandates" section inside your UPI app once a month.',
          'Pause or revoke mandates for any app you have not used in the last 30 days.',
          'Pay Yourself First: automate a ₹500–₹2,000 savings transfer right after income arrives.',
        ],
        howToUse: 'Open your UPI app today, go to Profile → AutoPay / Mandates, and cancel at least one unused recurring payment.',
        tryItHint: 'Test cutting ₹500 of Wants in the Budget Planner to see your yearly savings.',
        checkQuestion: {
          question: 'Where can you review and cancel recurring app subscriptions linked to your UPI?',
          options: [
            'Inside the AutoPay / Mandates section of your UPI app',
            'By uninstalling the app from your phone',
            'By changing your phone wallpaper',
          ],
          correctIndex: 0,
          explanation: 'Uninstalling an app does not cancel a UPI mandate — you must pause or revoke it inside your UPI app.',
        },
        terms: ['UPI', 'Subscription Trap', 'Pay Yourself First'],
      },
    ],
    quiz: [
      {
        id: 'bq-1',
        type: 'concept',
        question: 'In the 50/30/20 rule, what does the 50% cover?',
        options: ['Wants like concerts', 'Needs like rent and groceries', 'Luxury travel'],
        correctIndex: 1,
        explanation: '50% is meant for essential Needs.',
      },
      {
        id: 'bq-2',
        type: 'scenario',
        question: 'Aarav runs out of money by the 20th every month because of ₹100 snacks and 4 OTT apps. What is that?',
        options: ['Compound interest', 'Money leaks', 'Credit utilisation'],
        correctIndex: 1,
        explanation: 'Repeated small untracked spends and unused subscriptions are money leaks.',
      },
      {
        id: 'bq-3',
        type: 'concept',
        question: 'How big is a common emergency fund guideline once you start earning?',
        options: ['3 to 6 days of expenses', '3 to 6 months of basic expenses', '50 years of rent'],
        correctIndex: 1,
        explanation: '3 to 6 months of essential expenses gives a reliable safety cushion.',
      },
      {
        id: 'bq-4',
        type: 'scenario',
        question: 'Meena earns ₹30,000. Her Needs are ₹16,500 (55%). Should she give up on budgeting?',
        options: [
          'Yes, 50/30/20 is rigid',
          'No — adapt Wants to 25% so she still saves 20%',
          'Stop saving completely',
        ],
        correctIndex: 1,
        explanation: '50/30/20 is flexible — adapt Wants when city Needs are higher.',
      },
      {
        id: 'bq-5',
        type: 'concept',
        question: 'What does "Pay Yourself First" mean?',
        options: [
          'Move your savings goal aside right when income arrives',
          'Spend all income on day 1',
          'Take cash back on credit cards',
        ],
        correctIndex: 0,
        explanation: 'Saving at the start of the month makes sure your goal is not forgotten.',
      },
    ],
  },
  {
    id: 'credit',
    code: 'MOD // 03',
    title: 'Credit',
    subtitle: 'Understand credit cards, EMIs, credit scores, and "No-Cost EMI".',
    badgeName: 'Credit Smart',
    badgeCode: 'BDG-03',
    accentToken: 'var(--warn-color)',
    studyResources: [
      {
        title: 'Credit Score (Wikipedia)',
        source: 'en.wikipedia.org',
        url: 'https://en.wikipedia.org/wiki/Credit_score',
        description: 'How lenders evaluate creditworthiness, utilization, and repayment history.',
      },
      {
        title: 'Equated Monthly Installment / EMI (Wikipedia)',
        source: 'en.wikipedia.org',
        url: 'https://en.wikipedia.org/wiki/Equated_monthly_installment',
        description: 'How monthly loan EMIs split between principal and interest over tenure.',
      },
    ],
    lessons: [
      {
        id: 'cre-1',
        title: 'Credit Cards & Minimum Due Trap',
        duration: '2 min',
        summary: 'Paying only the "minimum due" keeps you paying steep interest.',
        body: [
          'A credit card lets you spend today and pay on the due date. If you pay the FULL bill on time, you usually pay ₹0 interest.',
          'If you pay only the "Minimum Due" (say 5% of the bill), the remaining 95% attracts 36%–42% annual interest AND new purchases lose the interest-free period.',
        ],
        example:
          'On a ₹10,000 bill, paying only ₹500 minimum due leaves ₹9,500 charging ~3% per month — turning a short purchase into months of debt.',
        tryItHint: 'Ask the AI Tutor: "Is paying only the minimum due bad?"',
        checkQuestion: {
          question: 'When do you avoid paying interest on normal credit card purchases?',
          options: [
            'When you pay only the minimum due',
            'When you pay the full statement balance on or before the due date',
            'Never',
          ],
          correctIndex: 1,
          explanation: 'Paying the full statement balance by the due date preserves the interest-free period.',
        },
        terms: ['Minimum Due', 'Billing Cycle', 'Grace Period'],
      },
      {
        id: 'cre-2',
        title: 'How EMIs Work',
        duration: '2 min',
        summary: 'Fixed monthly payments split between principal and interest.',
        body: [
          'EMI stands for Equated Monthly Instalment — a fixed amount you pay every month for a loan.',
          'Longer tenures lower the monthly EMI, which feels comfortable, but you end up paying much more total interest.',
        ],
        example:
          'A ₹50,000 loan at 12% for 12 months costs ₹4,442/month (₹3,309 total interest). Stretch it to 36 months and total interest jumps to ₹9,786!',
        tryItHint: 'Try ₹50,000 at 12% in the EMI Calculator and drag the Tenure slider.',
        checkQuestion: {
          question: 'If you keep the loan amount and rate the same, what happens when you double the tenure?',
          options: [
            'Monthly EMI drops, but total interest paid increases',
            'Total interest paid becomes zero',
            'Monthly EMI doubles',
          ],
          correctIndex: 0,
          explanation: 'Longer tenures mean smaller monthly payments but higher total interest.',
        },
        terms: ['EMI', 'Tenure', 'Reducing Balance'],
      },
      {
        id: 'cre-3',
        title: 'Credit Scores & Utilisation',
        duration: '2 min',
        summary: 'Why paying on time and using under 30% of your limit helps.',
        body: [
          'A credit score (typically 300–900 in India) shows lenders how reliably you repay borrowed money.',
          'Payment history matters most. Credit utilisation (how much of your card limit you use) matters next — try keeping usage under 30%.',
        ],
        example:
          'If your card limit is ₹20,000 and you regularly spend ₹18,000 (90% utilisation), lenders think you are stretched thin — even if you pay on time.',
        tryItHint: 'Look up "Credit utilisation" in the Glossary.',
        checkQuestion: {
          question: 'If your credit card limit is ₹10,000, what balance keeps utilisation under 30%?',
          options: ['₹9,000', '₹3,000 or less', '₹7,500'],
          correctIndex: 1,
          explanation: '30% of ₹10,000 is ₹3,000.',
        },
        terms: ['Credit Score', 'Credit Utilisation', 'Hard Enquiry'],
      },
      {
        id: 'cre-4',
        title: '"No-Cost EMI" & BNPL',
        duration: '2 min',
        summary: 'Always check processing fees, lost cash discounts, and late fines.',
        body: [
          '"No-Cost EMI" often works by giving an upfront discount equal to the loan interest — OR skipping the instant bank discount available on full payment.',
          'Also check for processing fees (₹199–₹499) and GST on the interest portion. With BNPL, missing one due date can hurt your credit score.',
        ],
        example:
          'A ₹12,000 phone might cost ₹11,000 upfront with an instant discount, or ₹12,000 on "No-Cost EMI" plus ₹299 processing fee — costing ₹1,299 extra.',
        keyTakeaways: [
          'Always compare Total Payable (EMI × months + processing fee + GST) against the upfront cash price.',
          'Never use BNPL for everyday groceries or impulse wants — late fees and bureau reporting apply.',
        ],
        howToUse: 'Before clicking "No-Cost EMI", multiply the monthly EMI by the tenure and add any processing fee to see the true price.',
        tryItHint: 'Check the total payable before clicking any BNPL offer.',
        checkQuestion: {
          question: 'What hidden cost can a "No-Cost EMI" still include?',
          options: [
            'Processing fees, GST on interest, or losing an instant upfront discount',
            'Free bonus warranty',
            'Zero paperwork guarantees',
          ],
          correctIndex: 0,
          explanation: 'Processing fees, GST, and missed upfront discounts are common hidden costs.',
        },
        terms: ['No-Cost EMI', 'BNPL', 'Processing Fee'],
      },
      {
        id: 'cre-5',
        title: 'Free Annual Credit Report & RBI Rights',
        duration: '2 min',
        summary: 'RBI entitles you to one free full credit report every year from each bureau.',
        body: [
          'Credit scores in India (such as CIBIL) range from 300 to 900. A score of 750+ generally unlocks faster approvals and lower loan interest rates, while under 30% Credit Utilization keeps your score healthy.',
          'Under RBI directives, every licensed Credit Information Company (CIBIL, Experian, Equifax, CRIF High Mark) must provide you one Free Full Credit Report (FFCR) with your score once every calendar year.',
        ],
        example:
          'Checking your free annual report lets you spot an old closed loan wrongly marked "open" or an unknown credit card opened in your name, and raise a dispute online.',
        keyTakeaways: [
          'CIBIL score range: 300–900 (750+ ideal, 650–749 fair, NH/-1 means no credit history yet).',
          'RBI bans banks from issuing unsolicited credit cards or upgrades without your explicit consent.',
          'Checking your own score directly on the bureau site is a "soft inquiry" and does NOT lower your score.',
        ],
        howToUse: 'Visit an official credit bureau portal once a year to download your free report and verify all loans and cards listed belong to you.',
        tryItHint: 'Use the EMI & Loan Reality Check tool to see how interest rates affect total loan cost.',
        checkQuestion: {
          question: 'Under RBI rules, how often can you get a Free Full Credit Report from each credit bureau?',
          options: [
            'Once every calendar year',
            'Only after taking a home loan',
            'Never — it always costs ₹1,000',
          ],
          correctIndex: 0,
          explanation: 'RBI mandates every credit bureau in India to provide one free full credit report with score per calendar year.',
        },
        terms: ['Credit Score', 'Credit Utilisation', 'Minimum Due'],
      },
    ],
    quiz: [
      {
        id: 'cq-1',
        type: 'scenario',
        question: 'Meena pays only the ₹500 Minimum Due on her ₹10,000 credit card bill. What happens?',
        options: [
          'The remaining ₹9,500 is interest-free forever',
          'High interest applies to the unpaid balance and new spends',
          'Her credit score doubles',
        ],
        correctIndex: 1,
        explanation: 'Paying only the minimum due triggers steep interest charges.',
      },
      {
        id: 'cq-2',
        type: 'concept',
        question: 'What does EMI stand for?',
        options: [
          'Easy Money Income',
          'Equated Monthly Instalment',
          'Electronic Merchant Invoice',
        ],
        correctIndex: 1,
        explanation: 'EMI means Equated Monthly Instalment.',
      },
      {
        id: 'cq-3',
        type: 'concept',
        question: 'What is a healthy credit utilisation target?',
        options: ['Under 30% of your credit limit', '95% every month', '110%'],
        correctIndex: 0,
        explanation: 'Keeping utilisation below 30% signals responsible credit use.',
      },
      {
        id: 'cq-4',
        type: 'scenario',
        question: 'Before picking "No-Cost EMI" on a ₹15,000 gadget, what should you check?',
        options: [
          'Processing fee, GST on interest, and whether full payment is cheaper',
          'Only the box colour',
          'Only the first month’s number',
        ],
        correctIndex: 0,
        explanation: 'Compare total out-of-pocket cost including fees and lost discounts.',
      },
      {
        id: 'cq-5',
        type: 'concept',
        question: 'What is the single biggest factor affecting a credit score?',
        options: ['Paying bills and EMIs on time', 'Your favourite colour', 'How many apps you install'],
        correctIndex: 0,
        explanation: 'Consistent on-time payments have the biggest positive impact.',
      },
    ],
  },
  {
    id: 'safety',
    code: 'MOD // 04',
    title: 'Digital Payment Safety',
    subtitle: 'Spot UPI tricks, fake KYC links, screen-sharing traps, and QR scams.',
    badgeName: 'Scam Spotter',
    badgeCode: 'BDG-04',
    accentToken: 'var(--nothing-red)',
    studyResources: [
      {
        title: 'Unified Payments Interface / UPI (Wikipedia)',
        source: 'en.wikipedia.org',
        url: 'https://en.wikipedia.org/wiki/Unified_Payments_Interface',
        description: 'How India’s instant UPI system works and why PINs are only for sending money.',
      },
      {
        title: 'Phishing & Payment Scams (Wikipedia)',
        source: 'en.wikipedia.org',
        url: 'https://en.wikipedia.org/wiki/Phishing',
        description: 'How fake KYC links, urgency traps, and impersonation scams trick victims.',
      },
    ],
    lessons: [
      {
        id: 'saf-1',
        title: 'The Golden Rule of UPI PIN',
        duration: '2 min',
        summary: 'Your UPI PIN is ONLY for sending money — NEVER for receiving.',
        body: [
          'Scammers often pretend to buy something from you online and say: "Scan this QR code or enter your PIN to receive ₹2,000."',
          'That is always a lie. Receiving money into your bank via UPI requires ZERO PIN entry and ZERO QR scanning.',
        ],
        example:
          'Shop owner Ramesh gets a call: "Approve this collect request and enter PIN to receive advance payment." Entering the PIN would SEND money out of Ramesh’s account!',
        tryItHint: 'Test a fake "enter PIN to receive" message inside Scam Check.',
        checkQuestion: {
          question: 'When do you need to enter your UPI PIN?',
          options: [
            'To receive a refund or prize',
            'ONLY when sending money out or checking balance',
            'Whenever a stranger sends a QR code',
          ],
          correctIndex: 1,
          explanation: 'UPI PINs authorize money leaving your account — never receiving.',
        },
        terms: ['UPI PIN', 'Collect Request', 'QR Scam'],
      },
      {
        id: 'saf-2',
        title: 'Fake KYC & Urgency Traps',
        duration: '2 min',
        summary: 'Threats like "Account blocked today!" push you to click without thinking.',
        body: [
          'Fraudsters send SMS or WhatsApp messages claiming your KYC expired or your SIM/bank will shut down in 2 hours unless you click a link.',
          'Real banks never ask for OTPs, PINs, or CVVs via links, calls, or WhatsApp.',
        ],
        example:
          'Fake message: "Dear customer, your account will be blocked today. Update KYC at bit.ly/kyc-now and share OTP." Notice the urgency + unknown link + OTP demand.',
        tryItHint: 'Paste the sample KYC message in Scam Check to see all red flags highlighted.',
        checkQuestion: {
          question: 'You receive an SMS saying your bank account will close today unless you click a link. What should you do?',
          options: [
            'Click quickly so it does not close',
            'Ignore the link and check directly inside your official bank app',
            'Reply with your OTP',
          ],
          correctIndex: 1,
          explanation: 'Always check inside the official app or call the official bank number.',
        },
        terms: ['KYC', 'Phishing', 'OTP'],
      },
      {
        id: 'saf-3',
        title: 'Screen-Sharing & Fake Screenshots',
        duration: '2 min',
        summary: 'Never install remote-access apps for "customer care" or trust SMS alone.',
        body: [
          'Fake customer care numbers found via search ads often ask victims to install screen-sharing apps (AnyDesk, QuickSupport) so they can watch OTPs arrive.',
          'Also, shop owners should verify incoming UPI payments inside their own UPI/bank app — never trust a buyer’s screenshot or fake SMS.',
        ],
        example:
          'A customer shows Ramesh a "Payment Successful" screenshot for ₹1,500, but Ramesh checks his own UPI app and sees nothing arrived.',
        tryItHint: 'Play the 10 Scam Stories mini-game in the Scam Check tab.',
        checkQuestion: {
          question: 'A caller claiming to be bank support asks you to install a screen-sharing app. What is this?',
          options: ['Standard bank procedure', 'A high-risk scam tactic', 'A way to boost interest'],
          correctIndex: 1,
          explanation: 'Banks never ask customers to install remote screen-sharing apps.',
        },
        terms: ['Screen-Sharing Scam', 'Fake Screenshot', 'Customer Care Fraud'],
      },
      {
        id: 'saf-4',
        title: 'What To Do If Scammed (1930)',
        duration: '2 min',
        summary: 'Act immediately: call your bank, dial 1930, and save evidence.',
        body: [
          'Speed matters in digital fraud. The first hour ("golden hour") gives banks the best chance to freeze suspicious transfers.',
          'Call your bank’s official helpline to freeze the account/card, dial India’s national cyber-crime helpline 1930, report on cybercrime.gov.in, and keep screenshots.',
        ],
        example:
          'Keep screenshots of the caller number, fake link, UTR/transaction ID, and chat messages before blocking.',
        keyTakeaways: [
          'Dial 1930 immediately — the Citizen Financial Cyber Frauds Reporting System can alert banks to freeze funds before withdrawal.',
          'File a formal report at cybercrime.gov.in with your UTR number and screenshots.',
        ],
        howToUse: 'Save 1930 in your contacts and note where to find the 12-digit UTR number in your UPI app transaction history.',
        tryItHint: 'Save 1930 in mind — FinCap keeps it visible in Safety reminders.',
        checkQuestion: {
          question: 'What is India’s national cyber-crime helpline number for payment fraud?',
          options: ['1930', '9999', '1234'],
          correctIndex: 0,
          explanation: '1930 is the national cyber-crime helpline in India.',
        },
        terms: ['Helpline 1930', 'CVV', 'Two-Factor Auth'],
      },
      {
        id: 'saf-5',
        title: 'UPI Limits, UPI Lite & Safe KYC Hygiene',
        duration: '2 min',
        summary: 'Use daily caps, UPI Lite for small spends, and official channels for KYC.',
        body: [
          'NPCI sets standard peer-to-peer UPI limits up to ₹1 lakh per day (higher ₹5 lakh limits apply only to verified categories like tax payments, healthcare, or education).',
          'For everyday chai, auto, or grocery spends, UPI Lite lets you load up to ₹5,000 in an on-device wallet for fast PIN-less payments up to ₹1,000 per transaction—keeping your main bank account balance safer in public.',
        ],
        example:
          'Following RBI’s "KYC – Your First Step to Safe Banking" guidance, if you receive an SMS about KYC expiry, close the message and check your official bank app or visit your branch.',
        keyTakeaways: [
          'Standard UPI P2P limit is up to ₹1 lakh/day; UPI Lite wallet holds up to ₹5,000 (₹1,000/txn PIN-less).',
          'UPI 123Pay supports feature phones with up to ₹10,000 per transaction.',
          'Never update KYC through SMS/WhatsApp links or share OTPs with anyone claiming to be bank support.',
        ],
        howToUse: 'Set a lower daily UPI limit in your bank app if you rarely make big transfers, and test suspicious messages in FinCap’s Scam Check.',
        tryItHint: 'Paste any suspicious KYC or UPI message into the Scam Check tool.',
        checkQuestion: {
          question: 'What is the safest way to handle an SMS claiming your bank KYC will expire tonight?',
          options: [
            'Click the SMS link and enter your OTP quickly',
            'Ignore the link and check directly inside your official bank app or branch',
            'Share your Aadhaar and PAN on WhatsApp',
          ],
          correctIndex: 1,
          explanation: 'Official banks never ask you to update KYC via random SMS links or share OTPs.',
        },
        terms: ['KYC Scam', 'UPI', 'Two-Factor Auth'],
      },
    ],
    quiz: [
      {
        id: 'sq-1',
        type: 'scenario',
        question: 'A buyer sends a UPI collect request saying "Enter PIN to receive ₹2,000". What happens if you enter your PIN?',
        options: [
          'You receive ₹2,000',
          '₹2,000 is deducted from YOUR account',
          'Nothing happens',
        ],
        correctIndex: 1,
        explanation: 'Entering your UPI PIN on a collect request sends money OUT.',
      },
      {
        id: 'sq-2',
        type: 'concept',
        question: 'Which detail should you NEVER share with anyone, even someone claiming to be from your bank?',
        options: ['Your first name', 'OTP, UPI PIN, or card CVV', 'Your city'],
        correctIndex: 1,
        explanation: 'OTPs, PINs, and CVVs are strictly secret.',
      },
      {
        id: 'sq-3',
        type: 'scenario',
        question: 'A stranger at a shop shows a "₹900 Paid" screenshot, but your UPI app shows ₹0 received. What should you trust?',
        options: [
          'Your own UPI app / bank SMS confirmation',
          'The buyer’s screenshot',
          'Wait 3 months',
        ],
        correctIndex: 0,
        explanation: 'Fake screenshot apps exist — always verify inside your own app.',
      },
      {
        id: 'sq-4',
        type: 'concept',
        question: 'Why do scam messages say "Account blocked in 2 hours"?',
        options: [
          'To create panic so you click without checking',
          'Because banks close at noon',
          'To help you save money',
        ],
        correctIndex: 0,
        explanation: 'False urgency prevents victims from pausing to verify.',
      },
      {
        id: 'sq-5',
        type: 'concept',
        question: 'If someone loses money to a UPI scam, which helpline should they call immediately?',
        options: ['1930', '1000', '5555'],
        correctIndex: 0,
        explanation: 'Call 1930 and your bank immediately to improve recovery chances.',
      },
    ],
  },
  {
    id: 'banking',
    code: 'MOD // 05',
    title: 'Banking & KYC',
    subtitle: 'Understand bank accounts, KYC rules, NEFT/IMPS/RTGS, and nominees.',
    badgeName: 'Banking Ready',
    badgeCode: 'BDG-05',
    accentToken: 'var(--trust-blue)',
    studyResources: [
      {
        title: 'Know Your Customer / KYC (Wikipedia)',
        source: 'en.wikipedia.org',
        url: 'https://en.wikipedia.org/wiki/Know_your_customer',
        description: 'Why banks verify identity documents and how KYC protects financial accounts.',
      },
      {
        title: 'National Electronic Funds Transfer / NEFT (Wikipedia)',
        source: 'en.wikipedia.org',
        url: 'https://en.wikipedia.org/wiki/National_Electronic_Funds_Transfer',
        description: 'How NEFT, IMPS, and RTGS bank-to-bank transfers work across India.',
      },
    ],
    lessons: [
      {
        id: 'bnk-1',
        title: 'Savings vs Zero-Balance (BSBD) Accounts',
        duration: '2 min',
        summary: 'Pick the right bank account without hidden minimum-balance penalties.',
        body: [
          'A regular Savings Account often requires a Monthly Average Balance (MAB) of ₹1,000 to ₹10,000. Falling below that can trigger penalty fees.',
          'A Basic Savings Bank Deposit (BSBD) or Jan Dhan account has zero minimum balance requirement and includes free basic ATM/UPI access.',
        ],
        example:
          'If you keep ₹1,500 in a ₹5,000-MAB account, you may lose ₹200+ in penalty fees. Switching to a BSBD account avoids this completely.',
        keyTakeaways: [
          'Always check the Monthly Average Balance (MAB) before opening a Savings Account.',
          'BSBD accounts require zero minimum balance under RBI rules.',
        ],
        howToUse: 'Check your current bank account statement for any "non-maintenance charges" and ask your branch about BSBD if needed.',
        tryItHint: 'Ask the AI Tutor to compare BSBD vs regular Savings Accounts.',
        checkQuestion: {
          question: 'Which bank account has no minimum balance requirement under RBI guidelines?',
          options: [
            'Basic Savings Bank Deposit (BSBD) account',
            'Premium Corporate Current account',
            'Overdraft Business account',
          ],
          correctIndex: 0,
          explanation: 'BSBD (and Jan Dhan) accounts require zero minimum balance.',
        },
        terms: ['Principal', 'UPI'],
      },
      {
        id: 'bnk-2',
        title: 'KYC & CKYC: Your First Step to Safe Banking',
        duration: '2 min',
        summary: 'Keep your identity records updated safely—only through official bank channels.',
        body: [
          'KYC (Know Your Customer) verifies your identity and address using official documents like Aadhaar, PAN, Passport, or Voter ID. Central KYC (CKYC) stores this once so you do not have to resubmit everywhere.',
          'Keeping KYC updated prevents account freezes—but never update KYC through SMS or WhatsApp links.',
        ],
        example:
          'RBI’s Financial Literacy Week 2026 theme "KYC – Your First Step to Safe Banking" reminds you to use only your bank’s official app, website, or branch for KYC.',
        keyTakeaways: [
          'CKYC gives you a 14-digit CKYC number usable across banks and financial institutions.',
          'Banks never ask for OTPs, PINs, or remote screen access to complete KYC.',
        ],
        howToUse: 'Check your bank app’s Profile/KYC status once a year so your account stays active without interruption.',
        tryItHint: 'Test any suspicious KYC message in FinCap’s Scam Check.',
        checkQuestion: {
          question: 'Where should you update your bank KYC if it is due?',
          options: [
            'Through a link sent by an unknown WhatsApp number',
            'Inside your official bank app, website, or branch',
            'By sharing your Aadhaar OTP over a phone call',
          ],
          correctIndex: 1,
          explanation: 'Always use official bank apps, websites, or branches for KYC updates.',
        },
        terms: ['KYC Scam', 'Two-Factor Auth'],
      },
      {
        id: 'bnk-3',
        title: 'UPI vs NEFT vs IMPS vs RTGS',
        duration: '2 min',
        summary: 'Choose the right bank transfer method based on speed and amount.',
        body: [
          'UPI is best for instant daily payments up to ₹1 lakh. IMPS works 24×7 for instant bank-to-bank transfers using account number + IFSC (typically up to ₹5 lakh).',
          'NEFT settles 24×7 in half-hourly batches with no minimum limit, while RTGS is meant for high-value instant transfers of ₹2 lakh and above.',
        ],
        example:
          'Paying ₹450 for groceries? Use UPI. Sending ₹1.5 lakh to a relative’s bank account immediately? Use IMPS or NEFT.',
        keyTakeaways: [
          'NEFT and RTGS online transfers from savings accounts are free under RBI rules.',
          'Always double-check the IFSC code and beneficiary name before confirming.',
        ],
        howToUse: 'Use NEFT/IMPS for larger bank transfers when UPI daily limits are reached.',
        tryItHint: 'Ask the AI Tutor when to pick IMPS vs NEFT.',
        checkQuestion: {
          question: 'Which transfer system is specifically meant for high-value transfers of ₹2 lakh and above?',
          options: ['UPI Lite', 'RTGS', 'Cash-on-Delivery'],
          correctIndex: 1,
          explanation: 'RTGS (Real Time Gross Settlement) is for transfers of ₹2 lakh and above.',
        },
        terms: ['UPI', 'Two-Factor Auth'],
      },
      {
        id: 'bnk-4',
        title: 'Nominee & Dormant Account Hygiene',
        duration: '2 min',
        summary: 'Adding a nominee protects your family from years of paperwork.',
        body: [
          'A nominee is the person your bank hands your money to if something happens to you. Adding a nominee takes 2 minutes in your bank app and saves your family from legal delays.',
          'Also, an account with no customer-initiated transaction for 2 years becomes "dormant/inoperative" (though it still earns savings interest).',
        ],
        example:
          'Making one small ₹100 transfer every few months keeps a secondary savings account active and easy to use.',
        keyTakeaways: [
          'Check that every bank account and FD has a nominee registered.',
          'Banks cannot charge a fee to reactivate an inoperative/dormant account.',
        ],
        howToUse: 'Open your bank app today and check "Nominee Details" on your savings account and FDs.',
        tryItHint: 'Ask the AI Tutor what happens to an account without a nominee.',
        checkQuestion: {
          question: 'After how long without customer transactions does a savings account become inoperative/dormant?',
          options: ['2 months', '2 years', '10 years'],
          correctIndex: 1,
          explanation: 'An account with no customer-initiated transactions for 2 years is classified as inoperative.',
        },
        terms: ['Emergency Fund', 'Principal'],
      },
    ],
    quiz: [
      {
        id: 'bnkq-1',
        type: 'concept',
        question: 'Which account requires zero minimum balance under RBI rules?',
        options: ['BSBD / Jan Dhan account', 'Corporate Current account', 'Priority Wealth account'],
        correctIndex: 0,
        explanation: 'BSBD accounts have zero minimum balance requirements.',
      },
      {
        id: 'bnkq-2',
        type: 'scenario',
        question: 'You want to transfer ₹3,00,000 instantly from one bank to another. Which works best?',
        options: ['UPI Lite', 'RTGS or IMPS', 'Sending cash by post'],
        correctIndex: 1,
        explanation: 'RTGS (₹2 lakh+) and IMPS support high-value instant bank transfers.',
      },
      {
        id: 'bnkq-3',
        type: 'concept',
        question: 'Why should you register a nominee on your bank account?',
        options: [
          'It doubles your interest rate',
          'It helps your family claim funds smoothly without legal delays',
          'It removes KYC requirements',
        ],
        correctIndex: 1,
        explanation: 'A nominee ensures smooth transfer of funds to your family.',
      },
    ],
  },
  {
    id: 'investing',
    code: 'MOD // 06',
    title: 'Saving & Investing',
    subtitle: 'Beat inflation safely with FDs, PPF, and understand how SIPs work.',
    badgeName: 'Goal Builder',
    badgeCode: 'BDG-06',
    accentToken: 'var(--safe-color)',
    studyResources: [
      {
        title: 'Inflation (Wikipedia)',
        source: 'en.wikipedia.org',
        url: 'https://en.wikipedia.org/wiki/Inflation',
        description: 'Why rising prices reduce the purchasing power of idle cash over time.',
      },
      {
        title: 'Mutual Funds in India (Wikipedia)',
        source: 'en.wikipedia.org',
        url: 'https://en.wikipedia.org/wiki/Mutual_funds_in_India',
        description: 'Overview of how mutual funds and SIPs work for long-term goals in India.',
      },
    ],
    lessons: [
      {
        id: 'inv-1',
        title: 'Inflation: Why Idle Cash Loses Value',
        duration: '2 min',
        summary: 'Prices rise over time—so money sitting idle buys less every year.',
        body: [
          'If everyday groceries and fees rise by ~5–6% a year (inflation), ₹1,000 kept in a cupboard buys less next year than it does today.',
          'Putting savings into accounts or instruments that earn interest helps protect your purchasing power.',
        ],
        example:
          'If a monthly bus pass costs ₹500 today and rises 6% a year, in 12 years it will cost roughly ₹1,000. Cash at 0% cannot keep up.',
        keyTakeaways: [
          'Always compare your return rate against inflation (real return = return − inflation).',
          'A 3% savings account loses purchasing power if inflation is 6%.',
        ],
        howToUse: 'Use the Interest Calculator (5–30 years) to see how compounding helps savings outpace inflation.',
        tryItHint: 'Compare 3% vs 7% over 15 years in the Interest Calculator.',
        checkQuestion: {
          question: 'What happens if your money earns 0% while inflation is 6% per year?',
          options: [
            'Your purchasing power shrinks each year',
            'Your money buys more next year',
            'Inflation has no effect on cash',
          ],
          correctIndex: 0,
          explanation: 'Rising prices mean idle cash buys fewer goods over time.',
        },
        terms: ['Compound Interest', 'Rule of 72'],
      },
      {
        id: 'inv-2',
        title: 'FD vs RD vs PPF: Safe Savings Options',
        duration: '2 min',
        summary: 'Match your goal timeline to Fixed Deposits, Recurring Deposits, or PPF.',
        body: [
          'A Fixed Deposit (FD) locks a lump sum for a fixed tenure at guaranteed interest. A Recurring Deposit (RD) lets you deposit a fixed amount every month.',
          'Public Provident Fund (PPF) is a government-backed 15-year long-term savings scheme with tax-free interest—great for long-term goals, though less liquid early on.',
        ],
        example:
          'Saving ₹1,000/month for a laptop next year? An RD fits well. Building a 15-year safety corpus? PPF is designed for that.',
        keyTakeaways: [
          'Keep 3–6 months of emergency money liquid (Savings/sweep-in FD) before locking money in 15-year schemes.',
          'Bank FDs and RDs are covered under DICGC ₹5 lakh per bank insurance.',
        ],
        howToUse: 'Match short-term goals (1–3 years) to RDs/FDs and long-term goals (10+ years) to long-horizon options.',
        tryItHint: 'Test a 10-year or 15-year horizon in the Interest Calculator.',
        checkQuestion: {
          question: 'Which option lets you save a fixed small amount every month for 1–3 years?',
          options: ['Recurring Deposit (RD)', 'Credit Card Cash Advance', 'Unregulated Chit'],
          correctIndex: 0,
          explanation: 'An RD is built for regular monthly deposits over a chosen tenure.',
        },
        terms: ['Tenure', 'Principal', 'Emergency Fund'],
      },
      {
        id: 'inv-3',
        title: 'What Are Mutual Funds & SIPs? (Concept Only)',
        duration: '2 min',
        summary: 'A mutual fund pools money from many people; a SIP invests a fixed amount regularly.',
        body: [
          'Instead of picking one company on your own, a mutual fund pools money from thousands of investors to hold a basket of stocks or bonds managed by professionals.',
          'A Systematic Investment Plan (SIP) is simply a method of investing a fixed amount (like ₹500/month) regularly—it averages out market ups and downs over long periods.',
        ],
        example:
          'If you invest ₹500/month via SIP, you buy more units when prices are low and fewer when prices are high, reducing timing stress.',
        keyTakeaways: [
          'Market-linked funds fluctuate in the short term—they are meant for long-term goals (5+ years), not emergency cash.',
          'FinCap teaches concepts only and never recommends specific funds or apps.',
        ],
        howToUse: 'Before investing in any market-linked product, ensure your emergency fund is ready and read SEBI’s official investor guides.',
        tryItHint: 'Ask the AI Tutor how SIPs differ from a Recurring Deposit.',
        checkQuestion: {
          question: 'What is a SIP (Systematic Investment Plan)?',
          options: [
            'A guaranteed 50% monthly profit scheme',
            'A disciplined way to invest a fixed amount regularly',
            'A type of credit card penalty',
          ],
          correctIndex: 1,
          explanation: 'A SIP is a regular, disciplined investment method—not a guaranteed-profit scheme.',
        },
        terms: ['Compound Interest', 'Pay Yourself First'],
      },
      {
        id: 'inv-4',
        title: 'Spotting "Double Your Money" Scams',
        duration: '2 min',
        summary: 'Guaranteed huge returns in weeks are almost always Ponzi or telegram scams.',
        body: [
          'No legitimate bank, mutual fund, or regulator can guarantee 20% per month or "double your money in 30 days".',
          'Fraudsters use fake trading apps, Telegram "VIP stock tip" groups, and celebrity deepfakes to lure beginners.',
        ],
        example:
          'If someone messages "Invest ₹5,000 today, get ₹15,000 in 7 days", it is a classic advance-fee or Ponzi scam.',
        keyTakeaways: [
          'Higher potential return always carries higher risk—guaranteed high returns do not exist.',
          'Verify any investment platform or advisor on SEBI’s official portal before sending a single rupee.',
        ],
        howToUse: 'Paste any suspicious "guaranteed return" pitch into FinCap’s Scam Check tool.',
        tryItHint: 'Test a fake "double your money" message in Scam Check.',
        checkQuestion: {
          question: 'A Telegram group promises "guaranteed 30% return every week". What should you do?',
          options: [
            'Invest a small amount to test it',
            'Treat it as a scam and never send money',
            'Borrow on a credit card to invest more',
          ],
          correctIndex: 1,
          explanation: 'Guaranteed high weekly returns are a classic hallmark of financial scams.',
        },
        terms: ['Phishing', 'Urgency Trap'],
      },
    ],
    quiz: [
      {
        id: 'invq-1',
        type: 'concept',
        question: 'Why does idle cash lose value over time?',
        options: ['Inflation raises prices', 'Banks shrink currency notes', 'Interest rates become negative'],
        correctIndex: 0,
        explanation: 'Inflation increases prices, reducing what idle cash can buy.',
      },
      {
        id: 'invq-2',
        type: 'concept',
        question: 'Where should your 3–6 month emergency fund be kept?',
        options: [
          'In a liquid savings account or sweep-in FD',
          'In a 15-year locked scheme',
          'In an unverified Telegram trading app',
        ],
        correctIndex: 0,
        explanation: 'Emergency funds must be safe and immediately accessible.',
      },
      {
        id: 'invq-3',
        type: 'scenario',
        question: 'An ad promises "Double your ₹10,000 in 15 days, 100% guaranteed". What is it?',
        options: ['A safe RBI bond', 'A financial scam', 'A regular Recurring Deposit'],
        correctIndex: 1,
        explanation: 'No legitimate investment guarantees doubling money in 15 days.',
      },
    ],
  },
];

// End of curriculum data

// Re-export glossary, scam stories, budget presets, and sample data
export type { GlossaryItem, ScamStory, BudgetPreset } from './glossaryData';
export { GLOSSARY_TERMS, SCAM_STORIES, BUDGET_PRESETS, SAMPLE_FAKE_MESSAGE } from './glossaryData';
