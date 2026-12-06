/**
 * German-style mortgage schedule.
 *
 * - Phase 1 (Zinsbindung): annuity with payment = interest on balance + Anfangstilgung
 *   (% of the ORIGINAL loan per year), constant monthly payment.
 * - Phase 2: remaining balance is amortized over the remaining loan term at the
 *   follow-up rate (standard re-fixing behaviour after the fixed period).
 * - Sondertilgung: extra annual repayment (% of original loan + fixed EUR), applied
 *   in December of each year. Payments stop when the balance is repaid.
 */

export interface MortgageResult {
  /** month-end outstanding balance, index = month (index 0 = start) */
  balance: number[];
  /** interest paid in each month */
  interest: number[];
  /** principal repaid in each month (incl. Sondertilgung) */
  principal: number[];
  /** effective money to the bank in each month */
  payment: number[];
  /** Sondertilgung (extra repayment) per month; a slice of `principal` */
  sonder: number[];
  /** commitment interest (Bereitstellungszinsen) per month during the draw phase */
  commitment: number[];
  totalInterest: number;
  /** total commitment interest paid during the draw phase */
  totalCommitment: number;
  /** months (0-based) in which scheduled payments occurred */
  paidUntil: number;
}

/** How the loan amortizes (roadmap 2a). */
export type TilgungShape = 'annuity' | 'linear' | 'grace' | 'bullet';

export interface MortgageInput {
  loan: number;
  fixedRatePct: number;
  fixedYears: number;
  followupRatePct: number;
  tilgungPct: number;
  termYears: number;
  sondertilgungPct: number; // of original loan, per year
  sondertilgungEur: number; // per year
  months: number;
  /** repayment shape; default 'annuity' (German standard, constant payment) */
  shape?: TilgungShape;
  /** for shape 'grace': interest-only years at the start */
  graceYears?: number;
  /** staged disbursement: months until the second half of the loan is drawn (0 = drawn at once, annuity shape only) */
  drawMonths?: number;
  /** Bereitstellungszinsen — commitment interest, annual % on the undrawn share */
  commitmentRatePct?: number;
}

export function mortgageSchedule(input: MortgageInput): MortgageResult {
  const {
    loan, fixedRatePct, fixedYears, followupRatePct,
    tilgungPct, termYears, sondertilgungPct, sondertilgungEur, months,
  } = input;
  const shape: TilgungShape = input.shape ?? 'annuity';
  const graceMonths = shape === 'grace' ? Math.max(0, Math.round((input.graceYears ?? 0) * 12)) : 0;
  // Two-phase draw (Bereitstellungszinsen): half of the loan is drawn at t0, the
  // other half after `drawMonths`. During the draw phase only the drawn half
  // accrues interest; the undrawn share costs commitment interest instead.
  const drawMonths = shape === 'annuity' ? Math.max(0, Math.round(input.drawMonths ?? 0)) : 0;
  const commitR = (input.commitmentRatePct ?? 0) / 100 / 12;
  const drawn0 = drawMonths > 0 ? loan / 2 : loan;

  const balance: number[] = new Array(months + 1);
  const interest: number[] = new Array(months);
  const principal: number[] = new Array(months);
  const payment: number[] = new Array(months);
  const sonder: number[] = new Array(months).fill(0);
  const commitment: number[] = new Array(months).fill(0);
  balance[0] = Math.max(0, drawn0);

  const rFixed = fixedRatePct / 100 / 12;
  const r2 = followupRatePct / 100 / 12;
  const fixedMonths = Math.max(0, Math.round(fixedYears * 12));
  const extraPerYear = (loan * sondertilgungPct) / 100 + sondertilgungEur;

  // Linear shape: constant principal per month over the full term (payment declines).
  const linearPrincipal = shape === 'linear'
    ? balance[0] / Math.max(1, termYears * 12)
    : 0;

  // German style: payment = monthly interest + monthly share of tilgung on the ORIGINAL loan
  let pay = balance[0] > 0 && shape !== 'bullet'
    ? balance[0] * rFixed + (loan * tilgungPct) / 100 / 12
    : 0;

  let totalInterest = 0;
  let totalCommitment = 0;
  let paidUntil = -1;

  for (let m = 0; m < months; m++) {
    // staged draw: the second half of the loan arrives at month `drawMonths`
    if (m === drawMonths && drawMonths > 0) balance[m] = Math.max(balance[m], loan);
    const b = balance[m];
    if (b <= 0.005) {
      balance[m + 1] = 0;
      interest[m] = 0;
      principal[m] = 0;
      payment[m] = 0;
      continue;
    }
    paidUntil = m;

    const r = m < fixedMonths ? rFixed : r2;

    // Draw phase: interest only on the drawn half, commitment interest on the
    // undrawn share; no amortization while the loan is not fully disbursed.
    if (m < drawMonths) {
      const int = b * rFixed;
      const comm = (loan - b) * commitR;
      interest[m] = int;
      commitment[m] = comm;
      principal[m] = 0;
      payment[m] = int + comm;
      balance[m + 1] = b;
      totalInterest += int;
      totalCommitment += comm;
      continue;
    }
    // After the second half is drawn, re-anchor the annuity over the remaining term.
    if (m === drawMonths && drawMonths > 0) {
      pay = annuityPayment(b, rFixed, Math.max(1, termYears * 12 - m));
    }

    // Phase transitions: end of fixed-rate period, and (grace shape) end of the
    // interest-only years. Both re-anchor the payment as an annuity over the
    // remaining term. Linear keeps its constant principal; bullet never amortizes.
    const atFixedEnd = m > 0 && m === fixedMonths
      && (shape === 'annuity' || (shape === 'grace' && m >= graceMonths));
    const atGraceEnd = m > 0 && m === graceMonths && graceMonths !== fixedMonths;
    if (atFixedEnd || atGraceEnd) {
      const remainingMonths = Math.max(1, termYears * 12 - m);
      pay = annuityPayment(b, r, remainingMonths);
    }

    let int = b * r;
    let princip: number;
    if (shape === 'bullet' || (shape === 'grace' && m < graceMonths)) {
      princip = 0;
    } else if (shape === 'linear') {
      princip = Math.min(linearPrincipal, b);
      pay = int + princip;
    } else {
      princip = Math.min(Math.max(0, pay - int), b);
    }

    interest[m] = int;
    principal[m] = princip;
    payment[m] = princip + int;
    balance[m + 1] = Math.max(0, b - princip);
    totalInterest += int;

    // Sondertilgung in December
    if ((m + 1) % 12 === 0 && extraPerYear > 0 && balance[m + 1] > 0) {
      const e = Math.min(extraPerYear, balance[m + 1]);
      balance[m + 1] -= e;
      principal[m] += e;
      payment[m] += e;
      sonder[m] = e;
    }
  }

  return { balance, interest, principal, payment, sonder, commitment, totalInterest, totalCommitment, paidUntil };
}

export function annuityPayment(B: number, rm: number, n: number): number {
  if (B <= 0) return 0;
  if (rm <= 0) return B / n;
  return (B * rm) / (1 - Math.pow(1 + rm, -n));
}

/** German convention: monthly payment = interest + tilgung % of the original loan / 12. */
export function germanAnnuityPayment(loan: number, ratePct: number, tilgungPct: number): number {
  return loan * (ratePct / 100 / 12) + (loan * tilgungPct) / 100 / 12;
}

/**
 * Effective annual rate of a Disagio loan (IRR): the borrower receives only
 * `disbursed` but pays `monthlyPayment` during the fixed period plus the
 * outstanding `balanceAtEnd` (Restschuld) at its end. The rate equating the
 * present value of those outflows to the disbursement is the effective rate.
 * Bisection on the NPV, which is strictly decreasing in the monthly rate rm.
 */
export function effectiveRatePct(disbursed: number, monthlyPayment: number, balanceAtEnd: number, fixedMonths: number): number {
  if (disbursed <= 0 || fixedMonths <= 0 || monthlyPayment <= 0) return 0;
  const npv = (rm: number) => {
    let s = 0;
    for (let k = 1; k <= fixedMonths; k++) s += monthlyPayment / Math.pow(1 + rm, k);
    return s + balanceAtEnd / Math.pow(1 + rm, fixedMonths) - disbursed;
  };
  if (npv(0) <= 0) return 0; // borrower pays back less than received — no positive IRR
  let lo = 0;
  let hi = 0.01; // 12 % p.a. monthly
  while (npv(hi) > 0 && hi < 1) hi *= 2;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (npv(mid) > 0) lo = mid;
    else hi = mid;
  }
  return ((lo + hi) / 2) * 1200;
}

/**
 * Rate surcharge (percentage points) for high loan-to-value, following typical
 * German bank pricing (Beleihungsauslauf):
 *   ≤ 60 % → best rate;  60–80 % → +0.25 pp;  > 80 % → +0.6 pp
 */
/** LTV-based pricing surcharge in %-points. KEEP IN SYNC: the thresholds and
 *  surcharges are restated in the ltv_rate_surcharge help texts (params.ts EN
 *  + params-de.ts DE). */
export function ltvSurchargePct(ltv: number): number {
  if (ltv > 0.8) return 0.6;
  if (ltv > 0.6) return 0.25;
  return 0;
}

export interface AmortYear {
  /** calendar year index (1-based) */
  year: number;
  /** total effective payments to the bank during the year */
  payment: number;
  interest: number;
  /** regular annuity principal (excl. Sondertilgung) */
  principal: number;
  sondertilgung: number;
  /** outstanding balance at year end */
  balanceEnd: number;
}

/** Aggregate a monthly mortgage schedule into per-year amortization rows. */
export function yearlyAmortization(res: MortgageResult, years: number): AmortYear[] {
  const rows: AmortYear[] = [];
  for (let y = 1; y <= years; y++) {
    const s = (y - 1) * 12;
    const e = Math.min(y * 12, res.interest.length);
    let payment = 0;
    let interest = 0;
    let principal = 0;
    let sondertilgung = 0;
    for (let m = s; m < e; m++) {
      payment += res.payment[m];
      interest += res.interest[m];
      principal += res.principal[m] - res.sonder[m];
      sondertilgung += res.sonder[m];
    }
    rows.push({ year: y, payment, interest, principal, sondertilgung, balanceEnd: res.balance[y * 12] ?? 0 });
  }
  return rows;
}
