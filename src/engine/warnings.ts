import { ParamState, switchOn, num } from './params';
import { loanAmountFor, ScenarioResult } from './simulate';
import { ltvSurchargePct } from './mortgage';

export interface SonderWarning {
  extra: number;
  cap: number;
  capPct: number;
}

export interface PaymentWarning {
  interestOnly: number;
  mp: number;
}

export interface RenterDepletedWarning {
  year: number;
}

/** Sondertilgung above the contractual cap — flagged by App as unlikely to be
 *  granted; the engine must not silently cap it. 0.5 % tolerance absorbs
 *  float noise so an exactly-at-cap setup never warns. */
export function sondertilgungWarning(state: ParamState): SonderWarning | null {
  const loan = loanAmountFor(state);
  if (loan <= 0) return null;
  if (!switchOn(state, 'sondertilgung_cap_pct')) return null; // cap check switched off
  const capPct = num(state, 'sondertilgung_cap_pct');
  const cap = (capPct / 100) * loan;
  const extra = (loan * num(state, 'sondertilgung_pct')) / 100 + num(state, 'sondertilgung_eur');
  return extra > cap * 1.005 ? { extra, cap, capPct } : null;
}

/** Payment-mode guard: the desired monthly payment must exceed the initial
 *  interest (annuity shape only — grace years are interest-only by design). */
export function paymentModeWarning(state: ParamState): PaymentWarning | null {
  if (Math.round(num(state, 'tilgung_mode')) !== 1) return null;
  if (Math.round(num(state, 'tilgung_shape')) !== 0) return null;
  const loan = loanAmountFor(state);
  if (loan <= 0) return null;
  const price = num(state, 'property_price');
  const ltv = loan / Math.max(1, price);
  const rate = num(state, 'fixed_rate') + (switchOn(state, 'ltv_rate_surcharge') ? ltvSurchargePct(ltv) : 0);
  const interestOnly = (loan * rate) / 100 / 12;
  const mp = num(state, 'monthly_payment');
  return mp <= interestOnly * 1.0005
    ? { interestOnly, mp }
    : null;
}

/** Renter's invested savings ran dry: from `year` on, the model assumes outside
 *  income to cover the rent cost difference (roadmap v5 2a). Only possible when
 *  'freed_cash_invested' is on — that is when the portfolio funds the difference. */
export function renterDepletedWarning(res: ScenarioResult): RenterDepletedWarning | null {
  return res.renterDepletedYear !== null ? { year: res.renterDepletedYear } : null;
}
