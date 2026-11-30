export interface InterestResult {
  principal: number;
  rate: number;
  years: number;
  compoundingPerYear: number;
  simpleFinal: number;
  simpleInterest: number;
  compoundFinal: number;
  compoundInterest: number;
  difference: number;
  yearlyPoints: Array<{
    year: number;
    simpleAmount: number;
    compoundAmount: number;
  }>;
}

export function calculateInterest(
  principal: number,
  annualRatePercent: number,
  years: number,
  compoundingPerYear: number = 1,
): InterestResult {
  const P = Math.max(0, principal);
  const R = Math.max(0, annualRatePercent);
  const T = Math.max(1, years);
  const n = Math.max(1, compoundingPerYear);
  const r = R / 100;

  const simpleInterest = P * r * T;
  const simpleFinal = P + simpleInterest;

  const compoundFinal = P * Math.pow(1 + r / n, n * T);
  const compoundInterest = compoundFinal - P;

  const yearlyPoints: InterestResult['yearlyPoints'] = [];
  for (let y = 0; y <= T; y++) {
    yearlyPoints.push({
      year: y,
      simpleAmount: Math.round(P + P * r * y),
      compoundAmount: Math.round(P * Math.pow(1 + r / n, n * y)),
    });
  }

  return {
    principal: P,
    rate: R,
    years: T,
    compoundingPerYear: n,
    simpleFinal: Math.round(simpleFinal),
    simpleInterest: Math.round(simpleInterest),
    compoundFinal: Math.round(compoundFinal),
    compoundInterest: Math.round(compoundInterest),
    difference: Math.round(compoundFinal - simpleFinal),
    yearlyPoints,
  };
}

export interface EmiResult {
  principal: number;
  annualRate: number;
  tenureMonths: number;
  monthlyEmi: number;
  totalPayment: number;
  totalInterest: number;
  principalPercent: number;
  interestPercent: number;
}

export function calculateEmi(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
): EmiResult {
  const P = Math.max(0, principal);
  const n = Math.max(1, Math.round(tenureMonths));
  const r = Math.max(0, annualRatePercent) / 12 / 100;

  let monthlyEmi = 0;
  if (r === 0) {
    monthlyEmi = P / n;
  } else {
    const factor = Math.pow(1 + r, n);
    monthlyEmi = (P * r * factor) / (factor - 1);
  }

  const totalPayment = monthlyEmi * n;
  const totalInterest = Math.max(0, totalPayment - P);
  const principalPercent = totalPayment > 0 ? Math.round((P / totalPayment) * 100) : 100;
  const interestPercent = 100 - principalPercent;

  return {
    principal: P,
    annualRate: annualRatePercent,
    tenureMonths: n,
    monthlyEmi: Math.round(monthlyEmi),
    totalPayment: Math.round(totalPayment),
    totalInterest: Math.round(totalInterest),
    principalPercent,
    interestPercent,
  };
}

export function formatINR(amount: number): string {
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}
