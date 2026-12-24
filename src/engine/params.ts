/**
 * Parameter registry — the single source of truth for every input of the model.
 *
 * Every parameter is:
 *  - toggleable (contributes 0 to the model when disabled), unless `toggleable: false`
 *  - enrollable into the Monte Carlo simulation with a variability range + distribution
 *
 * Kinds:
 *  - 'eur'   : Euro amounts
 *  - 'mrate' : EUR/month
 *  - 'pct'   : percent per year (stored as e.g. 5.0 meaning 5.0 %)
 *  - 'count' : plain number
 *  - 'switch': 0/1 checkbox
 *  - 'ratio' : correlation coefficient in [-1, 1]
 */

import { groupLabelDe, formGroupLabelDe } from './params-de';
import { groupLabelEs, formGroupLabelEs } from './params-es';
import { groupLabelIt, formGroupLabelIt } from './params-it';

export { labelOf, helpOf, selectOptionLabel } from './params-de';

export type Group =
  | 'global'
  | 'purchase'
  | 'mortgage'
  | 'rent'
  | 'invest'
  | 'appreciation'
  | 'correlations';

export type Kind = 'eur' | 'mrate' | 'pct' | 'count' | 'switch' | 'ratio' | 'select';

export type CorrTag = 'stocks' | 'property' | 'inflation';

export interface SelectOption {
  value: number;
  label: string;
  /** German variant for the UI (see params-de.ts). */
  labelDe?: string;
}

export interface ParamDef {
  key: string;
  label: string;
  /** German label; falls back to `label` when absent. */
  labelDe?: string;
  group: Group;
  kind: Kind;
  default: number;
  min?: number;
  max?: number;
  step?: number;
  /** for kind === 'select': the choices */
  options?: SelectOption[];
  /** hide the parameter when this returns false (evaluated against raw values) */
  visibleWhen?: (values: Record<string, number>) => boolean;
  /** false => always part of the model (no enable/disable switch in the UI) */
  toggleable?: boolean;
  /** input tier: 'essential' rows appear in the "Your situation" card (roadmap 2a);
   *  absent => advanced (reachable in the full tabbed form) */
  tier?: 'essential' | 'advanced';
  /** default state of the toggle */
  defaultOn?: boolean;
  /** Monte-Carlo correlation tag: shares a risk factor with other tagged params */
  corr?: CorrTag;
  /** Monte-Carlo-enrollable */
  mcable?: boolean;
  help?: string;
  /** German help text; falls back to `help` when absent. */
  helpDe?: string;
  /** UI icon (emoji) for the parameter box */
  icon?: string;
}

export const GROUP_LABELS: Record<Group, string> = {
  global: 'Global',
  purchase: 'Purchase costs (Germany)',
  mortgage: 'Financing / mortgage',
  rent: 'Renting',
  invest: 'Current capital & alternative investment',
  appreciation: 'Property value & sale',
  correlations: 'Monte-Carlo correlations',
};

export const GROUP_ORDER: Group[] = [
  'global',
  'purchase',
  'mortgage',
  'rent',
  'invest',
  'appreciation',
  'correlations',
];

/** Groups that appear as form tabs / Options sections (correlations have no on/off UI). */
export const MAIN_GROUPS: Group[] = GROUP_ORDER.filter((g) => g !== 'correlations');

/** Emoji per group for tab bars and section headers (kept next to GROUP_LABELS so they stay in sync). */
export const GROUP_ICONS: Record<Group, string> = {
  global: '🌍',
  purchase: '🧾',
  mortgage: '🏦',
  rent: '🔑',
  invest: '📈',
  appreciation: '🏡',
  correlations: '🎲',
};

/** Form tabs (roadmap 2c): one tab = one or more engine groups, params in
 *  registry order. Single source of tab structure — the tabbed form derives
 *  its tabs from this; the Options menu keeps the finer GROUP_ORDER split. */
export type FormTab = 'property' | 'financing' | 'renting' | 'investing';

export const FORM_GROUPS: { key: FormTab; icon: string; label: string; groups: Group[] }[] = [
  { key: 'property', icon: '🏠', label: 'Property & costs', groups: ['global', 'purchase', 'appreciation'] },
  { key: 'financing', icon: '🏦', label: 'Financing', groups: ['mortgage'] },
  { key: 'renting', icon: '🔑', label: 'Renting', groups: ['rent'] },
  { key: 'investing', icon: '📈', label: 'Investing', groups: ['invest'] },
];

export const PARAM_DEFS: ParamDef[] = [
  // ---------- Global ----------
  { key: 'horizon_years', label: 'Time horizon', group: 'global', kind: 'count', default: 25, min: 1, max: 50, step: 1, toggleable: false, tier: 'essential', help: 'Years to simulate.' },
  { key: 'inflation', label: 'Inflation rate', group: 'global', kind: 'pct', default: 2.0, min: 0, max: 10, step: 0.1, corr: 'inflation', mcable: true, help: 'Used to index recurring costs and, where toggled, rent and prices.' },
  { key: 'vol_inflation', label: 'Volatility — inflation (σ)', group: 'global', kind: 'pct', default: 1.0, min: 0, max: 10, step: 0.25, toggleable: false, help: 'Annual standard deviation of inflation in the Monte Carlo.' },

  // ---------- Purchase ----------
  { key: 'property_price', label: 'Property price', group: 'purchase', kind: 'eur', default: 500_000, min: 50_000, max: 5_000_000, step: 5000, toggleable: false, tier: 'essential', help: 'Agreed purchase price of the property (without transaction costs).' },
  { key: 'grunderwerbsteuer_rate', label: 'Grunderwerbsteuer (transfer tax)', group: 'purchase', kind: 'pct', default: 5.0, min: 3.5, max: 6.5, step: 0.5, mcable: true, help: 'Depends on Bundesland (3.5 %–6.5 %). % of price, one-off.' },
  { key: 'notary_rate', label: 'Notary & contract', group: 'purchase', kind: 'pct', default: 1.5, min: 0, max: 3, step: 0.1, mcable: true, help: '% of price, one-off.' },
  { key: 'grundbuch_rate', label: 'Grundbuch (land register)', group: 'purchase', kind: 'pct', default: 0.5, min: 0, max: 1.5, step: 0.1, mcable: true, help: '% of price, one-off.' },
  { key: 'makler_rate', label: 'Makler (agent) commission', group: 'purchase', kind: 'pct', default: 3.57, min: 0, max: 7.14, step: 0.01, mcable: true, help: '% of price, buyer\u2019s share — since late 2020 the commission is split 50/50 with the seller, so 3.57 % is the buyer\u2019s half of the usual 7.14 %. Varies by Bundesland.', },
  { key: 'renovation_budget', label: 'Renovation / modernization budget', group: 'purchase', kind: 'eur', default: 10_000, min: 0, max: 200_000, step: 1000, mcable: true, help: 'One-off spend right after purchase (kitchen, bathroom…). For energy retrofits (Dämmung, Heizungstausch) budget 20 000–60 000 € for classes F/G/H — or buy a better class instead.' },
  { key: 'energy_class', label: 'Energy efficiency class (Energieausweis)', group: 'purchase', kind: 'select', default: 3, options: [ { value: 0, label: 'A — passive house / new build', labelDe: 'A — Passivhaus / Neubau' }, { value: 1, label: 'B — very efficient', labelDe: 'B — sehr effizient' }, { value: 2, label: 'C — efficient', labelDe: 'C — effizient' }, { value: 3, label: 'D — average stock (typical)', labelDe: 'D — durchschnittlicher Bestand (typisch)' }, { value: 4, label: 'E — below average', labelDe: 'E — unterdurchschnittlich' }, { value: 5, label: 'F — poor', labelDe: 'F — schlecht' }, { value: 6, label: 'G — unrenovated', labelDe: 'G — unsaniert' }, { value: 7, label: 'H — very poor', labelDe: 'H — sehr schlecht' } ], toggleable: false, help: 'From the Energieausweis. Drives the maintenance surcharge below (older heating/façade = higher upkeep) and should guide your renovation budget.' },
  // KEEP IN SYNC with ENERGY_SURCHARGE_PP in simulate.ts
  { key: 'energy_upkeep', label: 'Energy-class maintenance surcharge', group: 'purchase', kind: 'switch', default: 1, toggleable: false, help: 'Adds a class-dependent surcharge to the maintenance reserve: A/B +0 pp, C +0.1, D +0.2, E +0.3, F +0.4, G +0.5, H +0.6 pp of the purchase price per year — poor classes cost noticeably more to keep up.' },
  { key: 'grundsteuer_annual', label: 'Grundsteuer (property tax)', group: 'purchase', kind: 'eur', default: 700, min: 0, max: 5000, step: 50, mcable: true, help: 'EUR/year, indexed to inflation.' },
  { key: 'building_insurance_annual', label: 'Building insurance (Wohngebäudevers.)', group: 'purchase', kind: 'eur', default: 350, min: 0, max: 3000, step: 25, mcable: true, help: 'EUR/year, indexed to inflation.' },
  { key: 'maintenance_rate', label: 'Maintenance reserve', group: 'purchase', kind: 'pct', default: 1.0, min: 0, max: 3, step: 0.1, mcable: true, help: '% of purchase price per year, indexed to inflation.' },
  { key: 'maintenance_lump_year', label: 'Lump-sum maintenance — year', group: 'purchase', kind: 'count', default: 25, min: 1, max: 50, step: 1, toggleable: false, visibleWhen: (v) => (v['maintenance_lump_amount'] ?? 0) > 0, help: 'Year in which the one-off maintenance event below is charged (e.g. new roof ~year 25, heating ~year 20). Only shown when the lump-sum event is enabled.' },
  { key: 'maintenance_lump_amount', label: 'Lump-sum maintenance event', group: 'purchase', kind: 'eur', default: 0, min: 0, max: 200_000, step: 5000, mcable: true, defaultOn: false, help: 'One-off spend in the year above (roof, heating, façade…). Paid from the buyer portfolio; on top of the yearly % reserve.' },
  { key: 'hausgeld_annual', label: 'Hausgeld / WEG (condo fees)', group: 'purchase', kind: 'eur', default: 0, min: 0, max: 24_000, step: 100, mcable: true, defaultOn: false, help: 'EUR/year if buying a condo; off by default (a house is assumed). Enable here and enter the amount.' },
  { key: 'hausgeld_indexation', label: 'Hausgeld indexation', group: 'purchase', kind: 'select', default: 0, options: [ { value: 0, label: 'Tracks inflation' }, { value: 1, label: 'Fixed (no indexation)' }, { value: 2, label: 'Custom rate' } ], toggleable: false, visibleWhen: (v) => (v['hausgeld_annual'] ?? 0) > 0, help: 'How the Hausgeld develops over the years: with inflation (default — property managers usually raise it periodically), fully fixed, or at a custom annual rate. Only shown when the Hausgeld is enabled.' },
  { key: 'hausgeld_index_rate', label: 'Hausgeld indexation rate', group: 'purchase', kind: 'pct', default: 2.0, min: 0, max: 15, step: 0.1, toggleable: false, visibleWhen: (v) => Math.round(v['hausgeld_indexation'] ?? 0) === 2 && (v['hausgeld_annual'] ?? 0) > 0, help: 'Annual increase of the Hausgeld in % (only used in custom-rate mode).' },

  // ---------- Mortgage ----------
  { key: 'equity', label: 'Equity / down payment available', group: 'mortgage', kind: 'eur', default: 150_000, min: 0, max: 5_000_000, step: 5000, toggleable: false, tier: 'essential', help: 'All liquid capital committed to the purchase (covers costs + part of price). Unused remainder stays invested.' },
  { key: 'couple_mode', label: 'Couple mode (two taxpayers)', group: 'mortgage', kind: 'switch', default: 0, toggleable: false, help: 'Explicitly switch to a joint assessment for two people: the Sparerpauschbetrag doubles (see below) and a second equity pool becomes available. The model still assumes one shared pool and one income stream — deliberate simplification.' },
  { key: 'equity_second', label: 'Second partner — equity', group: 'mortgage', kind: 'eur', default: 0, min: 0, max: 5_000_000, step: 5000, toggleable: false, visibleWhen: (v) => Math.round(v['couple_mode'] ?? 0) === 1, help: 'Additional liquid capital the second partner brings. Added to the down payment; unused remainder stays invested.' },
  { key: 'fixed_rate', label: 'Fixed interest rate', group: 'mortgage', kind: 'pct', default: 3.5, min: 0, max: 15, step: 0.05, mcable: true, tier: 'essential', help: 'Nominal annual rate during the Zinsbindung (fixed-rate) period.' },
  { key: 'disagio_pct', label: 'Disagio (upfront fee)', group: 'mortgage', kind: 'pct', default: 0, min: 0, max: 5, step: 0.25, toggleable: false, help: 'One-off fee paid to the bank for a lower rate, % of the nominal loan (0 = none). The bank disburses only (1 − Disagio) of the loan, so the shortfall is financed within the loan; the effective rate (shown in the results) is higher than the nominal rate. Rule of thumb: 1 % Disagio ≈ 0.15–0.25 pp lower nominal rate — check whether the effective rate is worth paying cash today.' },
  { key: 'fixed_years', label: 'Fixed-rate period (Zinsbindung)', group: 'mortgage', kind: 'count', default: 10, min: 1, max: 30, step: 1, mcable: true, tier: 'essential', help: 'Years the fixed rate is guaranteed.' },
  { key: 'followup_rate', label: 'Follow-up rate after fixed period', group: 'mortgage', kind: 'pct', default: 5.0, min: 0, max: 15, step: 0.25, toggleable: false, mcable: true, help: 'Assumed rate when re-fixing (or going variable) after Zinsbindung.' },
  { key: 'initial_tilgung', label: 'Initial amortization (Anfangstilgung)', group: 'mortgage', kind: 'pct', default: 2.0, min: 0.5, max: 10, step: 0.25, toggleable: false, mcable: true, visibleWhen: (v) => Math.round(v['tilgung_mode'] ?? 0) === 0, help: '% of the original loan repaid per year at the start.' },
  { key: 'tilgung_mode', label: 'Define repayment via', group: 'mortgage', kind: 'select', default: 0, options: [ { value: 0, label: 'Anfangstilgung (% p.a.)' }, { value: 1, label: 'Monthly payment (€/mo)' } ], toggleable: false, tier: 'essential', help: 'Choose how to specify the initial repayment: as an annual amortization rate (German convention, % of the original loan) or directly as the desired total monthly payment to the bank. In payment mode the implied Anfangstilgung is derived automatically (shown in the results).' },
  { key: 'monthly_payment', label: 'Desired monthly payment', group: 'mortgage', kind: 'mrate', default: 2_100, min: 100, max: 25_000, step: 25, toggleable: false, mcable: true, tier: 'essential', visibleWhen: (v) => Math.round(v['tilgung_mode'] ?? 0) === 1, help: 'Total monthly payment to the bank during the fixed-rate period (interest + amortization). The implied Anfangstilgung is derived from it — if the payment does not cover the initial interest, no amortization happens and the loan never shrinks.' },
  { key: 'loan_term_years', label: 'Full loan term', group: 'mortgage', kind: 'count', default: 30, min: 5, max: 40, step: 1, toggleable: false, help: 'Total life of the loan; follow-up payment amortizes over the remaining term.' },
  { key: 'tilgung_shape', label: 'Repayment shape', group: 'mortgage', kind: 'select', default: 0, options: [ { value: 0, label: 'Annuity (constant payment)' }, { value: 1, label: 'Linear (constant principal)' }, { value: 2, label: 'Grace years (Tilgungsfreijahre)' }, { value: 3, label: 'Bullet (interest only)' } ], toggleable: false, help: 'How the loan amortizes: annuity = constant total payment (German standard), linear = constant principal with declining payment, grace years = interest only for the first years then re-annuitized over the remaining term, bullet = interest only with the full balance due at the end (endfällig — pairs with Bauspar/KfW-style saving). The monthly-payment mode above only applies to the annuity shape.' },
  { key: 'grace_years', label: 'Grace years (Tilgungsfreijahre)', group: 'mortgage', kind: 'count', default: 5, min: 1, max: 15, step: 1, toggleable: false, visibleWhen: (v) => Math.round(v['tilgung_shape'] ?? 0) === 2, help: 'Number of years at the start of the loan in which only interest is paid and the balance does not shrink. Afterwards the payment re-annuitizes over the remaining term. Common with new builds while renting out or during construction.' },
  { key: 'draw_months', label: 'Draw period (staged disbursement, months)', group: 'mortgage', kind: 'count', default: 0, min: 0, max: 24, step: 1, toggleable: false, help: 'Staged disbursement for new builds (annuity shape only): half the loan is drawn at closing, the other half after this many months. 0 = drawn at once. During the draw phase no amortization happens and the undrawn share costs Bereitstellungszinsen (see below).' },
  { key: 'bereitstellung_pct', label: 'Bereitstellungszinsen (commitment interest)', group: 'mortgage', kind: 'pct', default: 3.0, min: 0, max: 10, step: 0.25, toggleable: false, visibleWhen: (v) => Math.round(v['draw_months'] ?? 0) > 0, help: 'Annual % the bank charges on the not-yet-drawn share of the loan during the draw period (typically 2–3 %, often free for the first 3 months — not modeled). Charged monthly on top of the payment.' },
  { key: 'sondertilgung_pct', label: 'Sondertilgung — % of loan / year', group: 'mortgage', kind: 'pct', default: 0, min: 0, max: 10, step: 0.5, mcable: true, help: 'Extra repayment as % of the *original* loan per year. Applied once a year in December in the model. Real contracts usually cap it (often 5 %) and sometimes exclude extra repayments in the first years — amounts above your cap setting are flagged in the results. Defaults to 0 = no extra repayments; enable in Features.' },
  { key: 'sondertilgung_eur', label: 'Sondertilgung — fixed amount / year', group: 'mortgage', kind: 'eur', default: 0, min: 0, max: 100_000, step: 1000, mcable: true, help: 'Extra repayment in EUR per year. Defaults to 0 = no extra repayments; enable in Features.' },
  { key: 'sondertilgung_cap_pct', label: 'Sondertilgung contract cap (for warning)', group: 'mortgage', kind: 'pct', default: 5, min: 0, max: 100, step: 0.5, toggleable: false, help: 'Most Sondertilgung clauses cap extra repayments at 5 % of the original loan per year — your contract may differ. The warning above the runs bar fires when your Sondertilgung exceeds this share; enter your contract value here.' },
  // KEEP IN SYNC with ltvSurchargePct() in mortgage.ts
  { key: 'ltv_rate_surcharge', label: 'LTV rate surcharge (Beleihungsauslauf)', group: 'mortgage', kind: 'switch', default: 1, toggleable: false, help: 'Bank pricing typically penalizes high loan-to-value: +0.25 % points above 60 % LTV, +0.6 % points above 80 % — applied to both fixed and follow-up rate. Switch on for realistic pricing when your equity is thin.' },

  // ---------- Rent ----------
  { key: 'rent_cold', label: 'Cold rent (Kaltmiete)', group: 'rent', kind: 'mrate', default: 1650, min: 200, max: 15_000, step: 50, mcable: true, tier: 'essential', help: 'Monthly, for a comparable property.' },
  { key: 'kaution_yield_pct', label: 'Kaution yield (deposit interest)', group: 'rent', kind: 'pct', default: 0, min: 0, max: 5, step: 0.1, mcable: true, help: 'Annual interest the rental deposit (Kaution, 3× cold rent) earns in its bank account, % p.a. Defaults to 0 — many German contracts pay little or nothing. The interest compounds into the deposit asset and comes back at move-out; untaxed, since the amounts are small.' },
  { key: 'nebenkosten_monthly', label: 'Nebenkosten / utilities', group: 'rent', kind: 'mrate', default: 250, min: 0, max: 3000, step: 25, mcable: true, help: 'Monthly warm-monthly surcharge (Heizung, Wasser…).' },
  { key: 'rent_increase', label: 'Rent growth', group: 'rent', kind: 'pct', default: 2.0, min: 0, max: 10, step: 0.1, corr: 'inflation', mcable: true, visibleWhen: (v) => Math.round(v['rent_increase_linked_to_inflation'] ?? 0) === 0, help: 'Nominal annual rent increase, applied exactly every year (fixed-rate mode). In Monte Carlo an enrolled rate is drawn once per run — uncertainty between runs, never year-to-year randomness within a run. Only shown in fixed-rate mode.' },
  { key: 'rent_increase_linked_to_inflation', label: 'Rent growth mode', group: 'rent', kind: 'select', default: 0, toggleable: false, options: [ { value: 0, label: 'Fixed annual rate', labelDe: 'Feste Jahresrate' }, { value: 1, label: 'Linked to inflation (CPI)', labelDe: 'An Inflation gekoppelt (VPI)' } ], help: 'Fixed annual rate: rent grows by exactly the Rent growth value every year of a run; Monte Carlo may vary the rate between runs (when enrolled) but never within a run. Linked to inflation (CPI): rent follows the scenario\u2019s inflation path, including Monte-Carlo inflation shocks; the Rent growth input is then inactive.' },
  { key: 'rent_upfront_costs', label: 'Relocation costs (kitchen, deposit provision…)', group: 'rent', kind: 'eur', default: 3000, min: 0, max: 50_000, step: 500, mcable: true, help: 'One-off cost when moving into the rental.' },

  // ---------- Investment ----------
  { key: 'capital_stocks', label: 'Current capital — stocks / equity funds', group: 'invest', kind: 'eur', default: 40_000, min: 0, max: 10_000_000, step: 1000, toggleable: false, help: 'Liquid capital available today held in stocks/broad equity ETFs. In the renting branch it stays invested; part of it can be consumed as equity when buying.' },
  { key: 'capital_bonds', label: 'Current capital — bonds / savings', group: 'invest', kind: 'eur', default: 15_000, min: 0, max: 10_000_000, step: 1000, toggleable: false, help: 'Fixed income & cash-like holdings.' },
  { key: 'dp_from_stocks', label: 'Part of stock funds used as down payment', group: 'invest', kind: 'eur', default: 0, min: 0, max: 10_000_000, step: 1000, toggleable: false, help: 'How much of your stock-fund holdings is reserved for the down payment. While renting, this money simply stays invested in stocks. When buying, it is sold to fund the purchase, and any unused down-payment remainder is invested with this mix. Leave both amounts at 0 to derive the split pro-rata from your portfolio mix.' },
  { key: 'dp_from_bonds', label: 'Part of bonds/savings used as down payment', group: 'invest', kind: 'eur', default: 0, min: 0, max: 10_000_000, step: 1000, toggleable: false, help: 'How much of your bonds/savings holdings is reserved for the down payment. While renting, this money simply stays invested in bonds. When buying, it is sold to fund the purchase, and any unused down-payment remainder is invested with this mix. Leave both amounts at 0 to derive the split pro-rata from your portfolio mix.' },
  { key: 'vorabpauschale', label: 'Vorabpauschale (annual fund prepayment tax)', group: 'invest', kind: 'switch', default: 1, toggleable: false, help: 'German law levies capital-gains tax on equity funds annually via the Vorabpauschale: Basisertrag = fund value × Basiszins × 70 %, taxed on the gain actually realized ( Teilfreistellung applies). Charging it annually (instead of only at sale) slightly reduces compounding — the honest German baseline.' },
  { key: 'expected_return_stocks', label: 'Expected return — stocks', group: 'invest', kind: 'pct', default: 7.0, min: 0, max: 20, step: 0.25, corr: 'stocks', mcable: true, tier: 'essential', help: 'Nominal p.a., before taxes.' },
  { key: 'vol_stocks', label: 'Volatility — stocks (σ)', group: 'invest', kind: 'pct', default: 15.0, min: 0, max: 40, step: 1, toggleable: false, help: 'Annual standard deviation used in the Monte Carlo.' },
  { key: 'expected_return_bonds', label: 'Expected return — bonds/savings', group: 'invest', kind: 'pct', default: 2.5, min: 0, max: 15, step: 0.25, toggleable: false, mcable: true, help: 'Nominal p.a., before taxes. Use rate 0 to model cash.' },
  { key: 'vol_bonds', label: 'Volatility — bonds (σ)', group: 'invest', kind: 'pct', default: 5.0, min: 0, max: 30, step: 1, toggleable: false, help: 'Annual standard deviation used in the Monte Carlo.' },
  { key: 'freed_cash_invested', label: 'Invest freed cash flow while renting', group: 'invest', kind: 'switch', default: 1, help: 'If the monthly cost of renting is lower than owning, invest the difference in the portfolio. Switching this off strongly biases the result — a warning is shown.' },
  { key: 'capital_gains_tax_rate', label: 'Capital gains tax (Abgeltungsteuer+Soli)', group: 'invest', kind: 'pct', default: 26.375, min: 0, max: 50, step: 0.025, toggleable: false, mcable: true, help: '25 % + 5.5 % Soli = 26.375 %.' },
  { key: 'teilfreistellung_rate', label: 'Teilfreistellung (equity fund exemption)', group: 'invest', kind: 'pct', default: 15.0, min: 0, max: 30, step: 1, mcable: true, help: 'Exemption applied to gains. 30 % for equity funds × fund share (e.g. 50 %) = 15 %.' },
  { key: 'sparerpauschbetrag', label: 'Sparerpauschbetrag (saver’s allowance)', group: 'invest', kind: 'eur', default: 1000, min: 0, max: 10_000, step: 100, toggleable: false, mcable: true, help: 'Tax-free gains per year (1000 € single / 2000 € couples).' },

  // ---------- Appreciation ----------
  { key: 'property_appreciation', label: 'Property value growth', group: 'appreciation', kind: 'pct', default: 2.0, min: -5, max: 10, step: 0.25, corr: 'property', mcable: true, help: 'Nominal annual growth of the property value.' },
  { key: 'vol_property', label: 'Volatility — property growth (σ)', group: 'appreciation', kind: 'pct', default: 4.0, min: 0, max: 30, step: 1, toggleable: false, help: 'Annual standard deviation of property value growth in the Monte Carlo.' },
  { key: 'appreciation_linked_to_inflation', label: 'Property growth tracks inflation', group: 'appreciation', kind: 'switch', default: 0, help: 'When on, property growth equals the inflation parameter.' },
  { key: 'sell_at_horizon', label: 'Sell property at end of horizon', group: 'appreciation', kind: 'switch', default: 1, help: 'Converts the property into cash (minus costs & taxes) in the final net worth.' },
  { key: 'selling_costs_rate', label: 'Selling costs (Makler+Notar on resale)', group: 'appreciation', kind: 'pct', default: 4.5, min: 0, max: 10, step: 0.5, toggleable: false, mcable: true, help: '% of the resale price, deducted if you sell.' },
  { key: 'capital_gains_tax_before_10y', label: 'Apply §23 EStG gains tax if sold before 10 y', group: 'appreciation', kind: 'switch', default: 1, help: 'Owner-occupied property: capital gains are tax-free after 10 years. Off = assume always exempt. The pre-10-year gain is taxed at the flat capital-gains rate (simplification: §23 gains are in reality taxed at the personal income-tax rate).' },

  // ---------- Correlations (MC only) ----------
  { key: 'corr_stocks_property', label: 'ρ(stocks, property)', group: 'correlations', kind: 'ratio', default: 0.3, min: -1, max: 1, step: 0.1, toggleable: false, help: 'Correlation of stock returns and property growth shocks.' },
  { key: 'corr_stocks_inflation', label: 'ρ(stocks, inflation)', group: 'correlations', kind: 'ratio', default: 0.2, min: -1, max: 1, step: 0.1, toggleable: false, help: 'Correlation between yearly stock shocks and inflation shocks in the Monte Carlo. Equity is often treated as a mild inflation hedge (0 … 0.3).' },
  { key: 'corr_rent_inflation', label: 'ρ(rent growth, inflation)', group: 'correlations', kind: 'ratio', default: 0.9, min: -1, max: 1, step: 0.1, toggleable: false, help: 'Correlation between across-run Monte-Carlo draws of the fixed rent-growth rate and of inflation (both enrolled). Not a year-to-year rent shock: in fixed-rate mode a run keeps one sampled rate for its whole horizon, and in inflation-linked mode rent follows inflation directly, so this correlation has no additional effect.' },
];

export const PARAM_MAP: Record<string, ParamDef> = Object.fromEntries(
  PARAM_DEFS.map((d) => [d.key, d]),
);

/** UI icons per parameter key (emoji, kept out of the engine data table for readability). */
export const ICON: Record<string, string> = {
  // global
  horizon_years: '📅',
  inflation: '🌡️',
  vol_inflation: '〰️',
  // purchase
  property_price: '🏠',
  energy_class: '⚡',
  energy_upkeep: '🔧',
  grunderwerbsteuer_rate: '🏛️',
  notary_rate: '✒️',
  grundbuch_rate: '📜',
  makler_rate: '🤝',
  renovation_budget: '🛠️',
  grundsteuer_annual: '🧾',
  building_insurance_annual: '🛡️',
  maintenance_rate: '🔧',
  maintenance_lump_year: '📅',
  maintenance_lump_amount: '🧱',
  hausgeld_annual: '🏢',
  hausgeld_indexation: '🏢',
  hausgeld_index_rate: '📈',
  // mortgage
  equity: '💰',
  couple_mode: '👥',
  equity_second: '🤝',
  fixed_rate: '💹',
  disagio_pct: '🧾',
  fixed_years: '⏳',
  followup_rate: '🔁',
  initial_tilgung: '📉',
  tilgung_mode: '🎛️',
  tilgung_shape: '🧭',
  grace_years: '🕊️',
  draw_months: '🏗️',
  bereitstellung_pct: '⏱️',
  monthly_payment: '💳',
  loan_term_years: '🗓️',
  sondertilgung_pct: '➕',
  sondertilgung_eur: '💶',
  sondertilgung_cap_pct: '📋',
  ltv_rate_surcharge: '🏦',
  vol_property: '〰️',
  // rent
  rent_cold: '🔑',
  kaution_yield_pct: '🏦',
  nebenkosten_monthly: '💡',
  rent_increase: '📈',
  rent_increase_linked_to_inflation: '🔗',
  rent_upfront_costs: '🚚',
  // investment
  capital_stocks: '🗂️',
  capital_bonds: '💵',
  vorabpauschale: '🏦',
  expected_return_stocks: '📊',
  vol_stocks: '🎢',
  expected_return_bonds: '🏦',
  vol_bonds: '🌊',
  dp_from_stocks: '📤',
  dp_from_bonds: '🏦',
  freed_cash_invested: '💸',
  capital_gains_tax_rate: '⚖️',
  teilfreistellung_rate: '🎁',
  sparerpauschbetrag: '🎟️',
  // appreciation
  property_appreciation: '🌱',
  appreciation_linked_to_inflation: '🔗',
  sell_at_horizon: '🏷️',
  selling_costs_rate: '📤',
  capital_gains_tax_before_10y: '⚖️',
  // correlations
  corr_stocks_property: '🔀',
  corr_stocks_inflation: '🔀',
  corr_rent_inflation: '🔀',
};

export function iconOf(key: string): string {
  return ICON[key] ?? '•';
}

/** Monte-Carlo distribution choices for an enrolled parameter. */
export type Dist = 'normal' | 'uniform' | 'triangular' | 'lognormal';

export interface McSpec {
  enabled: boolean;
  dist: Dist;
  min: number;
  max: number;
}

export interface ParamState {
  values: Record<string, number>;
  /** enable/disable switch per key (absent => def.defaultOn ?? true) */
  on: Record<string, boolean>;
  mc: Record<string, McSpec>;
}

export function defaultState(): ParamState {
  const values: Record<string, number> = {};
  const on: Record<string, boolean> = {};
  const mc: Record<string, McSpec> = {};
  for (const d of PARAM_DEFS) {
    values[d.key] = d.default;
    if (d.toggleable !== false) on[d.key] = d.defaultOn ?? true;
    if (d.mcable) {
      const spread = mcSpread(d);
      mc[d.key] = { enabled: false, dist: defaultDist(d), min: round(d.default - spread), max: round(d.default + spread) };
    }
    if (d.kind === 'switch') values[d.key] = d.default;
  }
  return { values, on, mc };
}

function round(x: number): number {
  return Math.round(x * 100) / 100;
}

function mcSpread(d: ParamDef): number {
  // A sensible default variability range: ±15 % of the default, at least one step.
  const s = Math.max(Math.abs(d.default) * 0.15, d.step ?? 1);
  return round(s);
}

function defaultDist(d: ParamDef): Dist {
  // Strictly-positive multiplicative quantities → lognormal; correlations/bounds → uniform.
  if (d.kind === 'ratio') return 'uniform';
  if (d.default > 0 && (d.kind === 'pct' || d.kind === 'eur' || d.kind === 'mrate')) return 'lognormal';
  return 'normal';
}

/** Effective value of a parameter: 0 when the toggle is off. */
export function num(state: ParamState, key: string): number {
  const d = PARAM_MAP[key];
  if (!d) throw new Error(`Unknown parameter: ${key}`);
  if (d.toggleable !== false && !(state.on[key] ?? d.defaultOn ?? true)) return 0;
  return state.values[key];
}

/** Switch helper: on = value flag with ON default */
export function switchOn(state: ParamState, key: string): boolean {
  return num(state, key) !== 0;
}

// --- UI language helpers (the switch itself lives in src/i18n.ts) ------------

/** Localized group label for the tab bar and the Options menu. */
export function groupLabel(g: Group, lang: 'de' | 'en' | 'es' | 'it'): string {
  if (lang === 'de') return groupLabelDe(g) ?? GROUP_LABELS[g];
  if (lang === 'es') return groupLabelEs(g) ?? GROUP_LABELS[g];
  if (lang === 'it') return groupLabelIt(g) ?? GROUP_LABELS[g];
  return GROUP_LABELS[g];
}

/** Localized label of a consolidated form tab (roadmap 2c). */
export function formGroupLabel(key: FormTab, lang: 'de' | 'en' | 'es' | 'it'): string {
  const def = FORM_GROUPS.find((f) => f.key === key);
  if (lang === 'de') return formGroupLabelDe(key) ?? def?.label ?? key;
  if (lang === 'es') return formGroupLabelEs(key) ?? def?.label ?? key;
  if (lang === 'it') return formGroupLabelIt(key) ?? def?.label ?? key;
  return def?.label ?? key;
}

/** Whether a param's input row is visible (visibleWhen is evaluated against raw values). */
export function defVisible(def: ParamDef, values: Record<string, number>): boolean {
  return !def.visibleWhen || def.visibleWhen(values);
}

/** On/off state of a param: switches read values[key], toggleables read on[key] with defaultOn fallback. */
export function paramIsOn(state: ParamState, def: ParamDef): boolean {
  return def.kind === 'switch'
    ? state.values[def.key] !== 0
    : state.on[def.key] ?? def.defaultOn ?? true;
}

/** Set a param's on/off state (immutable; handles switch vs toggleable in ONE place). */
export function setParamOn(state: ParamState, def: ParamDef, on: boolean): ParamState {
  return def.kind === 'switch'
    ? { ...state, values: { ...state.values, [def.key]: on ? 1 : 0 } }
    : { ...state, on: { ...state.on, [def.key]: on } };
}

// --- Feature profiles (roadmap v6 1a) ---------------------------------------
// One select applies a whole on/off configuration to the feature switches.
// Profiles set on-state only; values are never touched (a disabled param keeps
// its value, per num() semantics).

export type ProfileKey = 'simple' | 'standard' | 'full';

/** "Simple" turns these advanced extras off on top of the registry defaults. */
const SIMPLE_OFF = new Set([
  'sondertilgung_pct',
  'sondertilgung_eur',
  'kaution_yield_pct',
  'rent_upfront_costs',
  'maintenance_lump_amount',
  'hausgeld_annual',
]);

/** UI metadata for the profile select (engine-side so tests can pin it). */
export const FEATURE_PROFILES: { key: ProfileKey; icon: string; label: string; labelDe: string }[] = [
  { key: 'simple', icon: '🧭', label: 'Simple', labelDe: 'Einfach' },
  { key: 'standard', icon: '⚙️', label: 'Standard', labelDe: 'Standard' },
  { key: 'full', icon: '🧩', label: 'Full detail', labelDe: 'Alle Merkmale' },
];

/** Defs that appear in the Options menu (always-on params have no on/off UI). */
function profiledDefs(): ParamDef[] {
  return PARAM_DEFS.filter((d) => d.toggleable !== false || d.kind === 'switch');
}

/** Target on-state of a def under a profile. */
function profileTarget(def: ParamDef, key: ProfileKey): boolean {
  const switchDefault = def.kind === 'switch' ? def.default !== 0 : undefined;
  if (key === 'full') return true;
  if (key === 'standard') return switchDefault ?? def.defaultOn ?? true;
  return (switchDefault ?? def.defaultOn ?? true) && !SIMPLE_OFF.has(def.key);
}

/** Apply a feature profile: set the on-state of every Options-menu entry. */
export function applyFeatureProfile(state: ParamState, key: ProfileKey): ParamState {
  let next = state;
  for (const def of profiledDefs()) {
    const target = profileTarget(def, key);
    if (paramIsOn(next, def) !== target) next = setParamOn(next, def, target);
  }
  return next;
}

/** Which profile the current on-state matches, or 'custom' when drifted. */
export function currentProfile(state: ParamState): ProfileKey | 'custom' {
  const defs = profiledDefs();
  for (const key of ['standard', 'simple', 'full'] as ProfileKey[]) {
    const applied = applyFeatureProfile(state, key);
    if (defs.every((d) => paramIsOn(state, d) === paramIsOn(applied, d))) return key;
  }
  return 'custom';
}
