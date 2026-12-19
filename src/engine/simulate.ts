/**
 * Scenario & Monte-Carlo simulation engine.
 *
 * Core model (monthly resolution, yearly aggregation):
 *
 *  BUY branch
 *    - Equity pays price + transaction costs; any residual equity is invested.
 *    - Mortgage amortizes per mortgageSchedule.
 *    - Recurring costs (Grundsteuer, insurance, maintenance, Hausgeld) are
 *      indexed to inflation.
 *    - Net worth = property value − loan balance + invested portfolio (after
 *      liquidation tax) [− selling costs & §23 tax at horizon if selling].
 *
 *  RENT branch
 *    - Pays rent + Nebenkosten; rent growth per parameter (or CPI-linked).
 *    - The monthly cost difference (own − rent) flows into / out of the
 *      portfolio (if 'invest freed cash flow' is enabled).
 *    - Kaution (3× cold rent) is held as a refundable asset; increases are
 *      funded out of pocket each January (like the owner's maintenance).
 *    - Net worth = portfolio (after liquidation tax) + kaution.
 */

import { ParamState, num, switchOn } from './params';
import { mortgageSchedule, yearlyAmortization, AmortYear, MortgageResult, ltvSurchargePct, effectiveRatePct } from './mortgage';
import {
  Portfolio, TaxParams, newPortfolio, growMonth, deposit, withdrawGross,
  resetYearAllowance, payableTax, vorabpauschaleTax,
} from './invest';

export interface YearlyShocks {
  /** per-year gaussian shocks driving lognormal return paths */
  stocks: number[];
  property: number[];
  inflation: number[];
  /** per-year independent gaussian shock for bonds/savings; defaults to 0
   *  (deterministic) when absent — intentionally *not* the stock shock */
  bonds: number[];
}

export interface ScenarioResult {
  horizon: number;
  /** year labels 0..H */
  years: number[];
  nwBuy: number[];
  nwRent: number[];
  buyPortfolio: number[]; // after liquidation tax
  rentPortfolio: number[]; // after liquidation tax
  propertyValue: number[]; // gross market value
  loanBalance: number[]; // year-end
  kautionValue: number[];
  buyCumCost: number[]; // cumulative money out of pocket
  rentCumCost: number[];
  transactionCosts: number;
  loanAmount: number;
  /** loan-to-price ratio (Beleihungsauslauf ≈ loan / purchase price) */
  ltv: number;
  /** rate surcharge applied (percentage points on fixed + follow-up rate) */
  ltvSurcharge: number;
  /** outstanding balance at the end of the Zinsbindung (or horizon if shorter) */
  restschuldAtFixation: number;
  /** year index of the fixed-rate period end used for restschuldAtFixation */
  fixationYear: number;
  /** true when repayment was defined via a desired monthly payment */
  paymentMode: boolean;
  /** effective Anfangstilgung actually used (% of original loan p.a.; derived in payment mode) */
  effectiveTilgungPct: number;
  /** effective initial monthly payment to the bank during the fixed period */
  effectiveMonthlyPayment: number;
  /** effective annual fixed rate incl. LTV surcharge and Disagio (equals the nominal rate when no Disagio) */
  effectiveFixedRatePct: number;
  /** contractual (nominal) annual fixed rate incl. LTV surcharge, before Disagio */
  nominalFixedRatePct: number;
  totalInterest: number;
  /** total commitment interest (Bereitstellungszinsen) paid during the draw phase; 0 without staged disbursement */
  totalCommitment: number;
  /** monthly payment of the follow-up financing (Anschlussfinanzierung) after the
   *  fixed period ends — null when the fixed period outlasts the loan or the horizon */
  followupPayment: number | null;
  /** implied amortization rate of the first follow-up year (% of the original loan p.a.) */
  followupTilgungPct: number | null;
  /** yearly amortization rows (payment split into interest / principal / Sondertilgung);
   *  extends to the full loan term when it outlasts the horizon (roadmap v5.1 follow-up) */
  amortization: AmortYear[];
  terminalDiff: number;
  breakEvenYear: number | null; // first year (label) with nwBuy >= nwRent
  /** first year in which the renter's invested savings could not cover the
   *  rent cost difference (portfolio empty while renting was more expensive);
   *  null otherwise. Only tracked when 'freed_cash_invested' is on — without
   *  it the renter never funds anything from the portfolio. */
  renterDepletedYear: number | null;
  liquidationTaxBuy: number;
  liquidationTaxRent: number;
  /** exact factor accounting of the scenario, for the "what drives it" card */
  drivers: ScenarioDrivers;
}

/** Transparent factor numbers behind the terminal buy−rent difference. */
export interface ScenarioDrivers {
  /** total liquid wealth both branches start from (max of capital and equity) */
  wealthStart: number;
  /** property value at the horizon minus today's price */
  appreciationGain: number;
  transactionCosts: number;
  /** 0 when the property is not sold at the horizon */
  sellingCosts: number;
  /** §23 capital gains tax on an early sale; 0 when exempt */
  saleTax: number;
  /** loan0 − balance[H]: principal repaid within the horizon */
  principalPaid: number;
  totalInterest: number;
  /** Grundsteuer + insurance + Hausgeld + maintenance + lump sums over the horizon */
  ownerRecurringTotal: number;
  /** cold rent + Nebenkosten paid over the horizon (excl. kaution) */
  rentPaidTotal: number;
  /** net cash the renter moved into the portfolio (cost difference), signed */
  freedCashNet: number;
  buyPortfolioStart: number;
  buyPortfolioEnd: number;
  rentPortfolioStart: number;
  rentPortfolioEnd: number;
  kautionFinal: number;
  fixedRatePct: number;
  expectedReturnStocksPct: number;
  rentIncreasePct: number;
  propertyAppreciationPct: number;
  inflationPct: number;
}

// Energy-class maintenance surcharge (roadmap 2e): pp of price per year, classes A..H.
// KEEP IN SYNC: the numbers are restated in the energy_upkeep help texts
// (params.ts EN + params-de.ts DE).
const ENERGY_SURCHARGE_PP = [0, 0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6];

/** One-off purchase transaction costs (Grunderwerbsteuer, Notar, Grundbuch, Makler, renovation). */
export function transactionCostsFor(state: ParamState): number {
  const price = num(state, 'property_price');
  const rate =
    num(state, 'grunderwerbsteuer_rate') + num(state, 'notary_rate') +
    num(state, 'grundbuch_rate') + num(state, 'makler_rate');
  return (price * rate) / 100 + num(state, 'renovation_budget');
}

/** Total down payment: the equity plus the second partner's in couple mode. */
function equityFor(state: ParamState): number {
  return num(state, 'equity') + (switchOn(state, 'couple_mode') ? num(state, 'equity_second') : 0);
}

/** Disagio in % of the loan, clamped to [0, 95]. */
function disagioPctOf(state: ParamState): number {
  return Math.min(Math.max(num(state, 'disagio_pct'), 0), 95);
}

/** Loan needed for the purchase (price + transaction costs − equity), grossed up
 *  by the Disagio: the bank disburses only (1 − Disagio) of the nominal loan, so
 *  the shortfall is financed within the loan itself. */
export function loanAmountFor(state: ParamState): number {
  const base = Math.max(0, num(state, 'property_price') + transactionCostsFor(state) - equityFor(state));
  const disagio = disagioPctOf(state) / 100;
  return disagio > 0 ? base / (1 - disagio) : base;
}

/** Mutable per-simulation state shared by the phase helpers (roadmap v6 2a):
 *  initCtx() builds it, runYearBlock() advances it one year per call, and
 *  finishScenario() turns it into the ScenarioResult. Pure code move from the
 *  former monolithic runScenario() — no behavior change. */
interface SimCtx {
  state: ParamState;
  shocks?: YearlyShocks;
  v: (k: string) => number;
  sw: (k: string) => boolean;
  H: number;
  months: number;
  inflation: number;
  price: number;
  transactionCosts: number;
  equity: number;
  loanAmount: number;
  residualEquity: number;
  ltv: number;
  ltvSurcharge: number;
  effFixedRatePct: number;
  paymentMode: boolean;
  tilgungPct: number;
  termYears: number;
  mortgage: MortgageResult;
  restschuldAtFixation: number;
  fixationYear: number;
  followupPayment: number | null;
  followupTilgungPct: number | null;
  effectiveFixedRatePct: number;
  taxP: TaxParams;
  wealth: number;
  wStocks: number;
  wDp: number;
  muStocks: number;
  muBonds: number;
  sigmaStocks: number;
  sigmaBonds: number;
  gApprec: number;
  gRent: number;
  sigmaProp: number;
  sigmaInfl: number;
  kaution0: number;
  kautionYield: number;
  buyPortfolio: Portfolio;
  rentPortfolio: Portfolio;
  freedCash: boolean;
  yctx: { rentCostM: number; recurringM: number; rBlendM: number; rDpM: number; kaution: number };
  years: number[];
  nwBuy: number[];
  nwRent: number[];
  buyPortfolioSeries: number[];
  rentPortfolioSeries: number[];
  propertyValueSeries: number[];
  loanSeries: number[];
  kautionSeries: number[];
  buyCumCost: number[];
  rentCumCost: number[];
  propValue: number;
  cumBuy: number;
  cumRent: number;
  netFreed: number;
  renterDepletedYear: number | null;
  ownerRecurringTotal: number;
  costIdx: number;
  rentIdx: number;
  hausgeldIdx: number;
  prevYearStartVal: { buy: number; rent: number } | null;
  kautionInterestAcc: number;
}

/** Deposit or withdraw from a portfolio so the investor's pocket changes by d. */
function flow(p: Portfolio, d: number, taxP: TaxParams): void {
  if (d >= 0) {
    deposit(p, d);
  } else {
    const need = -d;
    const gainShare = p.value > 0 ? Math.max(0, 1 - p.basis / p.value) : 0;
    const tEff = gainShare * taxP.taxRate * (1 - taxP.teilfreistellung);
    const gross = tEff < 1 ? need / (1 - tEff) : need;
    withdrawGross(p, gross, taxP);
  }
}

/** Phase 1 — all setup: purchase side, mortgage (incl. follow-up stats and the
 *  Disagio effective rate), portfolios, growth parameters, year-0 series rows. */
function initCtx(state: ParamState, shocks?: YearlyShocks): SimCtx {
  const v = (k: string) => num(state, k);
  const sw = (k: string) => switchOn(state, k);

  const H = Math.max(1, Math.round(v('horizon_years')));
  const months = H * 12;
  const inflation = v('inflation') / 100;

  // --- Purchase side -------------------------------------------------------
  const price = v('property_price');
  const transactionCosts = transactionCostsFor(state);
  const equity = equityFor(state);
  // Loan definition lives in one place (loanAmountFor): price + transaction
  // costs − equity, grossed up by the Disagio (bank disburses only (1 − d) of
  // the nominal loan; the shortfall is financed within the loan itself).
  const loanAmount = loanAmountFor(state);
  const disagioPct = disagioPctOf(state);
  const residualEquity = Math.max(0, equity - price - transactionCosts);

  // LTV-based rate surcharge (Beleihungsauslauf pricing)
  const ltv = loanAmount / Math.max(1, price);
  const ltvSurcharge = sw('ltv_rate_surcharge') ? ltvSurchargePct(ltv) : 0;

  const effFixedRatePct = v('fixed_rate') + ltvSurcharge;

  // Initial repayment: directly as % p.a., or derived from a desired monthly payment
  const shapeNum = Math.round(v('tilgung_shape') ?? 0);
  const shape = (['annuity', 'linear', 'grace', 'bullet'] as const)[shapeNum] ?? 'annuity';
  const paymentMode = shapeNum === 0 && Math.round(v('tilgung_mode')) === 1;
  let tilgungPct = v('initial_tilgung');
  if (paymentMode && loanAmount > 0) {
    const mp = v('monthly_payment');
    const interestOnly = (loanAmount * effFixedRatePct) / 100 / 12;
    // payment − interest = amortization; expressed as % of the original loan p.a.
    tilgungPct = mp > interestOnly ? ((mp - interestOnly) * 12) / loanAmount * 100 : 0;
  }
  // Display value of the effective Anfangstilgung for non-annuity shapes
  const termYears = Math.round(v('loan_term_years'));
  if (shapeNum === 1) tilgungPct = termYears > 0 ? 100 / termYears : 0; // linear: constant principal
  if (shapeNum === 3) tilgungPct = 0; // bullet: no amortization

  // The schedule runs to the full loan term even when the horizon is shorter,
  // so the amortization view shows the payoff to zero (roadmap v5.1: follow-up
  // phase). Everything net-worth related still stops at the horizon.
  const schedMonths = Math.max(months, termYears * 12);
  const mortgageInput = {
    loan: loanAmount,
    fixedRatePct: effFixedRatePct,
    fixedYears: Math.round(v('fixed_years')),
    followupRatePct: v('followup_rate') + ltvSurcharge,
    tilgungPct,
    termYears,
    sondertilgungPct: v('sondertilgung_pct'),
    sondertilgungEur: v('sondertilgung_eur'),
    months: schedMonths,
    shape,
    graceYears: Math.round(v('grace_years') ?? 5),
    drawMonths: Math.round(v('draw_months') ?? 0),
    commitmentRatePct: v('bereitstellung_pct'),
  };
  const mortgage = mortgageSchedule(mortgageInput);

  const fixedMonths = Math.max(0, Math.round(v('fixed_years')) * 12);
  const fixationYear = Math.min(Math.round(v('fixed_years')), H);
  const restschuldAtFixation = mortgage.balance[Math.min(fixedMonths, months)];
  // Follow-up financing (roadmap v5.1): the re-anchored monthly payment and its
  // implied initial amortization rate (principal of the first follow-up year,
  // % of the original loan p.a.), shown when the fixed period ends with a
  // remaining balance inside the simulated schedule.
  const followupExists = fixedMonths > 0 && fixedMonths < schedMonths && mortgage.balance[fixedMonths] > 0.005;
  const followupPayment = followupExists ? mortgage.payment[fixedMonths] : null;
  const fuEnd = Math.min(fixedMonths + 12, schedMonths);
  const fuPrincipal =
    mortgage.principal.slice(fixedMonths, fuEnd).reduce((a, b) => a + b, 0) -
    mortgage.sonder.slice(fixedMonths, fuEnd).reduce((a, b) => a + b, 0);
  const followupTilgungPct = followupExists && loanAmount > 0 ? (fuPrincipal / loanAmount) * 100 : null;
  // Effective fixed rate incl. Disagio (IRR: disbursement vs payments + Restschuld
  // at the end of the fixed period; only computed for the annuity shape). The IRR
  // runs against a Sondertilgung-FREE schedule so voluntary extra repayments
  // don't distort the rate — it isolates the Disagio effect (roadmap v5 1d).
  const sonderActive = v('sondertilgung_pct') > 0 || v('sondertilgung_eur') > 0;
  const irrSchedule =
    shapeNum === 0 && loanAmount > 0 && disagioPct > 0 && sonderActive
      ? mortgageSchedule({ ...mortgageInput, sondertilgungPct: 0, sondertilgungEur: 0 })
      : mortgage;
  const effectiveFixedRatePct =
    shapeNum === 0 && loanAmount > 0 && disagioPct > 0
      ? effectiveRatePct(loanAmount * (1 - disagioPct / 100), irrSchedule.payment[0], irrSchedule.balance[Math.min(fixedMonths, months)], fixedMonths)
      : effFixedRatePct;

  // --- Portfolio setup -----------------------------------------------------
  const taxP: TaxParams = {
    taxRate: v('capital_gains_tax_rate') / 100,
    teilfreistellung: v('teilfreistellung_rate') / 100,
    // couple mode (roadmap 2f): joint assessment doubles the Sparerpauschbetrag
    allowance: v('sparerpauschbetrag') * (sw('couple_mode') ? 2 : 1),
  };

  const capStocks = num(state, 'capital_stocks');
  const capBonds = num(state, 'capital_bonds');
  const totalCapital = capStocks + capBonds;
  const wStocks = totalCapital > 0 ? capStocks / totalCapital : 1;

  // Total liquid wealth W (both branches must start from the SAME wealth):
  // the down payment is part of it. If the declared equity exceeds the modeled
  // portfolio, the remainder is other savings (e.g. a call-money account) that
  // the renting branch keeps invested; if equity is smaller, the capital not
  // used for the purchase stays invested in the buying branch.
  const wealth = Math.max(totalCapital, equity);

  // Custom down-payment origin (dp_from_stocks / dp_from_bonds): which part of
  // the holdings funds the purchase. While renting nothing is sold — the pool
  // earns its own composition regardless, so the renting branch is unaffected.
  // When buying, any *unused* down-payment remainder stays invested in its
  // origin assets: wDp is the stock weight of that remainder. Both amounts 0 →
  // pro-rata from the portfolio mix (exactly the previous behavior).
  const dpStocks = v('dp_from_stocks');
  const dpBonds = v('dp_from_bonds');
  const customDp = dpStocks > 0 || dpBonds > 0;
  let wDp = wStocks;
  if (customDp) {
    const eqS = Math.min(Math.max(dpStocks, 0), Math.min(capStocks, equity));
    const eqB = Math.min(Math.max(dpBonds, 0), Math.min(capBonds, Math.max(0, equity - eqS)));
    wDp = eqS + eqB > 0 ? eqS / (eqS + eqB) : wStocks;
  }

  const muStocks = v('expected_return_stocks') / 100;
  const muBonds = v('expected_return_bonds') / 100;
  const sigmaStocks = v('vol_stocks') / 100;
  const sigmaBonds = v('vol_bonds') / 100;

  const gApprec = sw('appreciation_linked_to_inflation') ? inflation : v('property_appreciation') / 100;
  const gRent = sw('rent_increase_linked_to_inflation') ? inflation : v('rent_increase') / 100;
  const sigmaProp = v('vol_property') / 100;
  const sigmaInfl = v('vol_inflation') / 100;

  const kaution0 = 3 * num(state, 'rent_cold');
  // Kaution yield (roadmap v5 3a): the deposit sits in a bank account and earns
  // kaution_yield_pct p.a. (default 0). The interest compounds into the deposit
  // asset and is returned at move-out — it is a return, not a cost, so it never
  // touches rentCumCost and stays untaxed (amounts are small).
  const kautionYield = v('kaution_yield_pct') / 100;
  let kautionInterestAcc = 0;
  // Buy branch: wealth not used as down payment (capital beyond equity) plus
  // any unused down-payment remainder stays invested.
  const buyPortfolio = newPortfolio(Math.max(0, wealth - equity) + residualEquity);
  const rentPortfolio = newPortfolio(Math.max(0, wealth - v('rent_upfront_costs') - kaution0));

  const freedCash = sw('freed_cash_invested');

  // per-year scratch context shared with the month loop below
  const yctx = { rentCostM: 0, recurringM: 0, rBlendM: 0, rDpM: 0, kaution: kaution0 };

  // --- Yearly series (row 0 = today, then labels 1..H) ----------------------
  const years: number[] = [0];
  const nwBuy: number[] = [price - loanAmount + (buyPortfolio.value - payableTax(buyPortfolio, taxP))];
  const nwRent: number[] = [rentPortfolio.value - payableTax(rentPortfolio, taxP) + kaution0];
  const buyPortfolioSeries: number[] = [nwBuy[0] - (price - loanAmount)];
  const rentPortfolioSeries: number[] = [nwRent[0] - kaution0];
  const propertyValueSeries: number[] = [price];
  const loanSeries: number[] = [loanAmount];
  const kautionSeries: number[] = [kaution0];
  const buyCumCost: number[] = [0];
  const rentCumCost: number[] = [0];

  let propValue = price;
  let cumBuy = 0;
  let cumRent = 0;
  // driver accounting (results.drivers)
  let netFreed = 0; // net cash the renter invested (positive) / withdrew (negative)
  let renterDepletedYear: number | null = null; // first year the renter's savings ran dry
  let ownerRecurringTotal = 0; // Grundsteuer, Hausgeld, maintenance, insurance…

  // cumulative index factors (correct compounding across shocked years)
  let costIdx = 1;
  let rentIdx = 1;
  let hausgeldIdx = 1; // cumulative Hausgeld index (mode-dependent)
  // portfolio values at the start of the previous calendar year (for the Vorabpauschale)
  let prevYearStartVal: { buy: number; rent: number } | null = null;

  return {
    state, shocks, v, sw,
    H, months, inflation,
    price, transactionCosts, equity, loanAmount, residualEquity, ltv, ltvSurcharge,
    effFixedRatePct, paymentMode, tilgungPct, termYears, mortgage,
    restschuldAtFixation, fixationYear, followupPayment, followupTilgungPct, effectiveFixedRatePct,
    taxP, wealth, wStocks, wDp,
    muStocks, muBonds, sigmaStocks, sigmaBonds, gApprec, gRent, sigmaProp, sigmaInfl,
    kaution0, kautionYield, buyPortfolio, rentPortfolio, freedCash, yctx,
    years, nwBuy, nwRent, buyPortfolioSeries, rentPortfolioSeries,
    propertyValueSeries, loanSeries, kautionSeries, buyCumCost, rentCumCost,
    propValue, cumBuy, cumRent, netFreed, renterDepletedYear, ownerRecurringTotal,
    costIdx, rentIdx, hausgeldIdx, prevYearStartVal, kautionInterestAcc,
  };
}

/** Phase 2 — advance the simulation by one year: Vorabpauschale & allowance
 *  reset, yearly rates and index factors, recurring costs, Kaution top-up,
 *  lump-sum maintenance event, 12 months of portfolio growth and freed-cash
 *  flow, then the year-end series rows. */
function runYearBlock(ctx: SimCtx, y: number): void {
  const {
    state, shocks, v, sw, taxP, mortgage, yctx, freedCash,
    inflation, gApprec, gRent, sigmaProp, sigmaInfl,
    muStocks, muBonds, sigmaStocks, sigmaBonds, wStocks, wDp,
    buyPortfolio, rentPortfolio, months, price, kautionYield,
    years, nwBuy, nwRent, buyPortfolioSeries, rentPortfolioSeries,
    propertyValueSeries, loanSeries, kautionSeries, buyCumCost, rentCumCost,
  } = ctx;
  let {
    propValue, cumBuy, cumRent, netFreed, renterDepletedYear, ownerRecurringTotal,
    costIdx, rentIdx, hausgeldIdx, prevYearStartVal, kautionInterestAcc,
  } = ctx;
  const m = y * 12;

  // Vorabpauschale for the previous calendar year (assessed each January):
  // only from the second year on — a fund sold within its first year pays
  // no prepayment tax. Sparerpauschbetrag stays reserved for liquidation.
  if (sw('vorabpauschale') && y >= 1 && prevYearStartVal !== null) {
    vorabpauschaleTax(buyPortfolio, taxP, prevYearStartVal.buy);
    vorabpauschaleTax(rentPortfolio, taxP, prevYearStartVal.rent);
  }
  resetYearAllowance(buyPortfolio);
  resetYearAllowance(rentPortfolio);

  const zs = shocks ? shocks.stocks[y] : 0;
  const zp = shocks ? shocks.property[y] : 0;
  const zi = shocks ? shocks.inflation[y] : 0;
  const zb = shocks ? (shocks.bonds?.[y] ?? 0) : 0;

  const annualInfl = (1 + inflation) * shockFactor(sigmaInfl, zi) - 1;
  const propGrow = (1 + gApprec) * shockFactor(sigmaProp, zp) - 1;
  // Fixed mode: the configured rate applies exactly, every year — no hidden
  // year-to-year rent randomness. Monte-Carlo uncertainty comes only from
  // across-run draws of an enrolled rent_increase (one draw per run).
  const annualRentGrow = sw('rent_increase_linked_to_inflation')
    ? annualInfl
    : gRent;

  propValue *= 1 + propGrow;

  // Yearly cumulative index factors: costs and rent are indexed by the
  // *product* of each year's grown factor, so a one-year shock moves only
  // that year's level forward (not `pow(current rate, years passed)`).
  costIdx *= 1 + annualInfl;
  rentIdx *= 1 + annualRentGrow;
  // In the deterministic (no-shocks) run use raw expected values; in MC the
  // lognormal factor makes E[wealth growth] ≈ nominal expectation.
  const annualStockRet = (1 + muStocks) * shockFactor(sigmaStocks, zs) - 1;
  const annualBondRet = (1 + muBonds) * shockFactor(sigmaBonds, zb) - 1;
  const rStocksM = Math.pow(1 + annualStockRet, 1 / 12) - 1;
  const rBondsM = Math.pow(1 + annualBondRet, 1 / 12) - 1;
  const rBlendM = wStocks * rStocksM + (1 - wStocks) * rBondsM;
  // invested down-payment remainder (buy branch) grows at its origin mix
  const rDpM = wDp * rStocksM + (1 - wDp) * rBondsM;

  const rentColdY = num(state, 'rent_cold') * rentIdx;
  const nebenkostenY = num(state, 'nebenkosten_monthly') * costIdx;
  const hgMode = Math.round(num(state, 'hausgeld_indexation'));
  if (hgMode === 0) hausgeldIdx = costIdx;             // tracks inflation (incl. shocks)
  else if (hgMode === 2) hausgeldIdx *= 1 + num(state, 'hausgeld_index_rate') / 100;
  // Energy-class maintenance surcharge (roadmap 2e): A/B 0 → H +0.6 pp of price
  const energySurchargePct =
    sw('energy_upkeep') ? (ENERGY_SURCHARGE_PP[Math.round(v('energy_class'))] ?? 0) : 0;
  const recurringMonthly =
    (num(state, 'grundsteuer_annual') * costIdx +
      num(state, 'building_insurance_annual') * costIdx +
      num(state, 'hausgeld_annual') * (hgMode === 1 ? 1 : hausgeldIdx) +
      (num(state, 'maintenance_rate') / 100) * price * costIdx +
      (energySurchargePct / 100) * price * costIdx) / 12;
  ownerRecurringTotal += recurringMonthly * 12;
  const kaution = 3 * rentColdY;

  // Kaution top-up: when rent grows, the deposit must be topped up to
  // 3× the new cold rent — funded out of pocket, exactly like the buy
  // branch funds its lump-sum maintenance (and refunded if it shrinks).
  // The Kaution is a refundable ASSET (tracked in kautionValue and part of
  // nwRent), so it is deliberately NOT part of the rentCumCost series
  // (roadmap v5 1b): costs are money gone, deposits come back.
  const kautionDelta = kaution - yctx.kaution;
  if (kautionDelta !== 0) {
    flow(rentPortfolio, -kautionDelta, taxP);
  }

  // lump-sum maintenance event (roof, heating…) — paid by the owner
  const lumpYear = Math.round(num(state, 'maintenance_lump_year'));
  const lumpAmount = num(state, 'maintenance_lump_amount');
  const lumpNow = lumpAmount > 0 && y + 1 === lumpYear;
  if (lumpNow) {
    cumBuy += lumpAmount;
    ownerRecurringTotal += lumpAmount;
    flow(buyPortfolio, -lumpAmount, taxP);
  }

  // stash per-year values for the 12 months of this year (closure vars)
  yctx.rentCostM = rentColdY + nebenkostenY;
  yctx.recurringM = recurringMonthly;
  yctx.rBlendM = rBlendM;
  yctx.rDpM = rDpM;
  yctx.kaution = kaution;

  // year-start portfolio values — the Vorabpauschale base for this year,
  // applied at the start of the *next* year's block
  prevYearStartVal = { buy: buyPortfolio.value, rent: rentPortfolio.value };

  // run 12 months
  for (let mm = m; mm < m + 12 && mm < months; mm++) {
    growMonth(buyPortfolio, yctx.rDpM);
    growMonth(rentPortfolio, yctx.rBlendM);

    const ownCostM = mortgage.payment[mm] + yctx.recurringM;
    const rentCostM = yctx.rentCostM;
    cumBuy += ownCostM;
    cumRent += rentCostM;

    const d = ownCostM - rentCostM;
    netFreed += d;
    if (freedCash) {
      // renting more expensive than owning and nothing left to withdraw:
      // the model would silently assume outside income — record the year
      // so the UI can warn (roadmap v5 2a).
      if (d < 0 && rentPortfolio.value <= 0.005 && renterDepletedYear === null) {
        renterDepletedYear = y + 1;
      }
      flow(rentPortfolio, d, taxP);
    }
  }

  // year-end row
  const yEnd = y + 1;
  const propAfterSaleReady = propValue;
  const lqBuy = payableTax(buyPortfolio, taxP);
  const lqRent = payableTax(rentPortfolio, taxP);
  // the deposit asset: target (3× rent) plus accumulated, compounding interest
  kautionInterestAcc = kautionInterestAcc * (1 + kautionYield) + yctx.kaution * kautionYield;
  const kautionAsset = yctx.kaution + kautionInterestAcc;

  years.push(yEnd);
  nwBuy.push(propAfterSaleReady - mortgage.balance[m + 12] + (buyPortfolio.value - lqBuy));
  nwRent.push(rentPortfolio.value - lqRent + kautionAsset);
  buyPortfolioSeries.push(buyPortfolio.value - lqBuy);
  rentPortfolioSeries.push(rentPortfolio.value - lqRent);
  propertyValueSeries.push(propAfterSaleReady);
  loanSeries.push(mortgage.balance[m + 12]);
  kautionSeries.push(kautionAsset);
  buyCumCost.push(cumBuy);
  rentCumCost.push(cumRent);

  // write the mutable scalars back to the shared context
  ctx.propValue = propValue;
  ctx.cumBuy = cumBuy;
  ctx.cumRent = cumRent;
  ctx.netFreed = netFreed;
  ctx.renterDepletedYear = renterDepletedYear;
  ctx.ownerRecurringTotal = ownerRecurringTotal;
  ctx.costIdx = costIdx;
  ctx.rentIdx = rentIdx;
  ctx.hausgeldIdx = hausgeldIdx;
  ctx.prevYearStartVal = prevYearStartVal;
  ctx.kautionInterestAcc = kautionInterestAcc;
}

/** Phase 3 — terminal sale at the horizon, break-even scan and the
 *  ScenarioResult assembly (incl. the drivers factor accounting). */
function finishScenario(ctx: SimCtx): ScenarioResult {
  const {
    v, sw, taxP, mortgage, yctx, H, months, termYears, price, loanAmount,
    transactionCosts, ltv, ltvSurcharge, restschuldAtFixation, fixationYear,
    paymentMode, tilgungPct, effFixedRatePct, effectiveFixedRatePct,
    followupPayment, followupTilgungPct, wealth, equity, residualEquity,
    kaution0, kautionInterestAcc, propValue, cumBuy, cumRent, netFreed,
    ownerRecurringTotal, renterDepletedYear,
    years, nwBuy, nwRent, buyPortfolio, rentPortfolio,
    buyPortfolioSeries, rentPortfolioSeries, propertyValueSeries, loanSeries,
    kautionSeries, buyCumCost, rentCumCost,
  } = ctx;

  // Terminal adjustment: sell the property at the horizon
  const last = nwBuy.length - 1;
  let sellingCosts = 0;
  let saleTax = 0;
  if (sw('sell_at_horizon') && H >= 1) {
    const saleValue = propValue;
    sellingCosts = (saleValue * v('selling_costs_rate')) / 100;
    // §23 EStG gain base = sale price − (purchase price + acquisition costs).
    // Transaction costs (Grunderwerbsteuer, Notar, Grundbuch, Makler, renovation)
    // are part of the acquisition costs and reduce the taxable gain (audit 2026-12-19).
    const gain = saleValue - price - transactionCosts;
    const exempt = H >= 10 || !sw('capital_gains_tax_before_10y') || gain <= 0;
    saleTax = exempt ? 0 : gain * taxP.taxRate;
    const proceeds = saleValue - sellingCosts - saleTax;
    nwBuy[last] = nwBuy[last] - saleValue + proceeds;
  }

  let breakEvenYear: number | null = null;
  for (let i = 1; i < years.length; i++) {
    if (nwBuy[i] >= nwRent[i]) {
      breakEvenYear = years[i];
      break;
    }
  }

  return {
    horizon: H,
    years,
    nwBuy,
    nwRent,
    buyPortfolio: buyPortfolioSeries,
    rentPortfolio: rentPortfolioSeries,
    propertyValue: propertyValueSeries,
    loanBalance: loanSeries,
    kautionValue: kautionSeries,
    buyCumCost,
    rentCumCost,
    transactionCosts,
    loanAmount,
    ltv,
    ltvSurcharge,
    restschuldAtFixation,
    fixationYear,
    paymentMode,
    effectiveTilgungPct: tilgungPct,
    effectiveMonthlyPayment: mortgage.payment[0],
    effectiveFixedRatePct,
    nominalFixedRatePct: effFixedRatePct,
    // horizon totals: the schedule may run past the horizon, but the drivers
    // and the "total interest" stat describe the simulated window only
    totalInterest: mortgage.interest.slice(0, months).reduce((a, b) => a + b, 0),
    totalCommitment: mortgage.commitment.slice(0, months).reduce((a, b) => a + b, 0),
    followupPayment,
    followupTilgungPct,
    amortization: yearlyAmortization(mortgage, Math.max(H, termYears)),
    terminalDiff: nwBuy[last] - nwRent[last],
    breakEvenYear,
    renterDepletedYear,
    liquidationTaxBuy: payableTax(buyPortfolio, taxP),
    liquidationTaxRent: payableTax(rentPortfolio, taxP),
    drivers: {
      wealthStart: wealth,
      appreciationGain: propValue - price,
      transactionCosts,
      sellingCosts,
      saleTax,
      principalPaid: loanAmount - mortgage.balance[Math.min(months, mortgage.balance.length - 1)],
      totalInterest: mortgage.interest.slice(0, months).reduce((a, b) => a + b, 0),
      ownerRecurringTotal,
      rentPaidTotal: cumRent,
      freedCashNet: netFreed,
      buyPortfolioStart: Math.max(0, wealth - equity) + residualEquity,
      buyPortfolioEnd: buyPortfolio.value,
      rentPortfolioStart: Math.max(0, wealth - v('rent_upfront_costs') - kaution0),
      rentPortfolioEnd: rentPortfolio.value,
      kautionFinal: yctx.kaution + kautionInterestAcc,
      fixedRatePct: effFixedRatePct,
      expectedReturnStocksPct: v('expected_return_stocks'),
      rentIncreasePct: v('rent_increase'),
      propertyAppreciationPct: v('property_appreciation'),
      inflationPct: v('inflation'),
    },
  };
}

/** Full deterministic (or shocked) scenario: setup → H year blocks → finish. */
export function runScenario(state: ParamState, shocks?: YearlyShocks): ScenarioResult {
  const ctx = initCtx(state, shocks);
  for (let y = 0; y < ctx.H; y++) runYearBlock(ctx, y);
  return finishScenario(ctx);
}


/** Normal(0,1) shock → lognormal multiplier with E[factor] = 1 per year.
 *  With z = 0 (deterministic run) the factor is 1, so the nominal path uses
 *  the raw expected return — not the median of the stochastic path. */
export function shockFactor(sigma: number, z: number): number {
  if (z === 0 || sigma <= 0) return 1;
  return Math.exp(sigma * z - (sigma * sigma) / 2);
}
