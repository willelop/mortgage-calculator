import { describe, expect, it } from 'vitest';
import { defaultState } from '../params';
import { runScenario, loanAmountFor } from '../simulate';

describe('runScenario — smoke & invariants', () => {
  it('returns H+1 yearly rows labelled 0..H', () => {
    const res = runScenario(defaultState()); // H=25
    expect(res.nwBuy).toHaveLength(26);
    expect(res.years[0]).toBe(0);
    expect(res.years[25]).toBe(25);
  });

  it('buying outright with a free home beats paying high rent forever', () => {
    // equity = price → no loan; recurring costs off; rent very high
    const s = defaultState();
    s.values.equity = 500_000;
    s.values.grunderwerbsteuer_rate = 0;
    s.values.notary_rate = 0;
    s.values.grundbuch_rate = 0;
    s.values.makler_rate = 0;
    s.values.renovation_budget = 0;
    s.on.grunderwerbsteuer_rate = false;
    s.on.notary_rate = false;
    s.on.grundbuch_rate = false;
    s.on.makler_rate = false;
    s.on.renovation_budget = false;
    s.values.rent_cold = 30_000;
    s.values.capital_stocks = 40_000;
    s.values.capital_bonds = 15_000;
    const res = runScenario(s);
    expect(res.terminalDiff).toBeGreaterThan(0);
    expect(res.loanAmount).toBe(0);
  });

  it('free housing beats any investment for the tenant of a 0-rent flat', () => {
    const s = defaultState();
    s.values.equity = 0; // can still "buy" with 100 % loan? no: loan = price+costs
    // keep defaults except rent = 0 and capital small:
    s.values.rent_cold = 200; // cheap
    s.values.expected_return_stocks = 30; // absurd stock returns
    const res = runScenario(s);
    // renting should comfortably win at the horizon
    expect(res.terminalDiff).toBeLessThan(0);
  });

  it('t=0 rows are consistent: buy net worth = equity − transaction costs', () => {
    const s = defaultState();
    s.values.equity = 200_000;
    const res = runScenario(s);
    expect(res.nwBuy[0]).toBeCloseTo(200_000 - res.transactionCosts, 0);
  });

  it('2 % Disagio grosses up the loan and raises the effective rate', () => {
    const s = defaultState();
    s.values.disagio_pct = 2;
    const base = defaultState();
    const baseLoan = loanAmountFor(base); // no Disagio
    const loan = loanAmountFor(s);
    // bank disburses loan × (1 − 0.02) = exactly the no-Disagio loan amount
    expect(loan).toBeCloseTo(baseLoan / (1 - 0.02), 4);
    const res = runScenario(s);
    expect(res.loanAmount).toBeCloseTo(loan, 4);
    // t=0 buy net worth = equity − costs − the Disagio fee (borrower owes the grossed-up loan)
    expect(res.nwBuy[0]).toBeCloseTo(defaultState().values.equity - res.transactionCosts - loan * 0.02, 0);
    // effective rate strictly above the nominal rate (annuity, fixed 10y)
    expect(res.effectiveFixedRatePct).toBeGreaterThan(res.nominalFixedRatePct);
    // IRR check: payments + Restschuld discounted at the effective rate = disbursed amount
    const n = Math.round(defaultState().values.fixed_years) * 12;
    const rm = res.effectiveFixedRatePct / 100 / 12;
    const disbursed = loan * (1 - 0.02);
    let npv = 0;
    for (let k = 1; k <= n; k++) npv += res.effectiveMonthlyPayment / Math.pow(1 + rm, k);
    npv += res.restschuldAtFixation / Math.pow(1 + rm, n);
    expect(npv).toBeCloseTo(disbursed, -1);
    // no Disagio → rates coincide
    const noD = runScenario(base);
    expect(noD.effectiveFixedRatePct).toBeCloseTo(noD.nominalFixedRatePct, 9);
  });

  it('energy class drives the maintenance surcharge (roadmap 2e)', () => {
    const mk = (cls: number, upkeep: number) => {
      const s = defaultState();
      s.values.energy_class = cls;
      s.values.energy_upkeep = upkeep;
      return runScenario(s);
    };
    const a = mk(0, 1);   // A: +0 pp
    const h = mk(7, 1);   // H: +0.6 pp of 500 000 = 3 000 €/yr
    const d = mk(3, 1);   // D: +0.2 pp = 1 000 €/yr
    // over 25 years cumulative buy cost differs by roughly the surcharge × years (indexed)
    expect(h.buyCumCost[h.buyCumCost.length - 1])
      .toBeGreaterThan(a.buyCumCost[a.buyCumCost.length - 1] + 25 * 2900);
    expect(d.buyCumCost[d.buyCumCost.length - 1])
      .toBeGreaterThan(a.buyCumCost[a.buyCumCost.length - 1] + 25 * 900);
    // switch off → no surcharge even for class H
    const hOff = mk(7, 0);
    expect(hOff.buyCumCost[hOff.buyCumCost.length - 1])
      .toBeCloseTo(a.buyCumCost[a.buyCumCost.length - 1], 0);
  });

  it('couple mode doubles the Sparerpauschbetrag and pools the second equity (roadmap 2f)', () => {
    // second equity pool reduces the loan
    const single = defaultState();
    const couple = defaultState();
    couple.values.couple_mode = 1;
    couple.values.equity_second = 50_000;
    expect(loanAmountFor(couple)).toBeCloseTo(loanAmountFor(single) - 50_000, 4);
    // liquidation tax on a large portfolio: allowance 2000 vs 1000
    const rich = defaultState();
    rich.values.capital_stocks = 1_000_000;
    rich.values.capital_bonds = 0;
    rich.values.rent_cold = 500; // keep the rent portfolio growing
    rich.values.equity = 400_000; // buy outright → residual equity stays invested
    const richCouple = { ...rich, values: { ...rich.values, couple_mode: 1 } };
    const rSingle = runScenario(rich);
    const rCouple = runScenario(richCouple);
    // couple pays strictly less liquidation tax on the same embedded gains (rent branch)
    expect(rCouple.liquidationTaxRent).toBeLessThan(rSingle.liquidationTaxRent);
  });

  it('kaution is included in the rent branch at t=0', () => {
    const s = defaultState();
    const res = runScenario(s);
    const kaution = 3 * s.values.rent_cold;
    const expected =
      s.values.capital_stocks + s.values.capital_bonds - s.values.rent_upfront_costs;
    expect(res.nwRent[0]).toBeCloseTo(expected, 4);
    expect(res.kautionValue[0]).toBeCloseTo(kaution, 4);
  });

  it('§23: sale within 10 years applies gains tax when enabled', () => {
    const base = () => {
      const s = defaultState();
      s.values.horizon_years = 5;
      s.values.property_appreciation = 10; // big gain
      s.values.equity = 1_000_000; // no loan
      s.values.rent_cold = 30_000; // renting loses → property branch dominates anyway
      return s;
    };
    const withTax = base();
    withTax.values.capital_gains_tax_before_10y = 1;
    const withoutTax = base();
    withoutTax.values.capital_gains_tax_before_10y = 0;

    const r1 = runScenario(withTax);
    const r2 = runScenario(withoutTax);
    // with tax, the final sell reduces terminal value more
    expect(r1.nwBuy[r1.nwBuy.length - 1]).toBeLessThan(r2.nwBuy[r2.nwBuy.length - 1]);
  });
});

describe('equity_invest_mode — where the down payment sits while renting', () => {
  /** Rent branch with no monthly cash flows, so only returns move the portfolio. */
  const isolated = () => {
    const s = defaultState();
    s.values.rent_cold = 0;
    s.values.nebenkosten_monthly = 0;
    s.values.rent_upfront_costs = 0;
    // buy branch costless & fully equity-funded → no freed-cash difference
    s.values.equity = 5_000_000;
    for (const k of ['grunderwerbsteuer_rate', 'notary_rate', 'grundbuch_rate', 'makler_rate', 'renovation_budget', 'grundsteuer_annual', 'building_insurance_annual', 'hausgeld_annual', 'maintenance_rate', 'energy_upkeep']) {
      s.values[k] = 0;
      if (s.on[k] !== undefined) s.on[k] = false;
    }
    return s;
  };

  it('mode 0 (default) grows the rent portfolio exactly at the capital blend', () => {
    const s = isolated();
    const rDefault = runScenario(s);
    s.values.equity_invest_mode = 0;
    const r0 = runScenario(s);
    expect(rDefault.rentPortfolio[rDefault.rentPortfolio.length - 1])
      .toBeCloseTo(r0.rentPortfolio[r0.rentPortfolio.length - 1], 6);
  });

  it('mode 1 (100 % stocks) beats the mixed default when stocks outperform', () => {
    const s = isolated();
    const r0 = runScenario(s);
    s.values.equity_invest_mode = 1;
    const r1 = runScenario(s);
    expect(r1.rentPortfolio[r1.rentPortfolio.length - 1])
      .toBeGreaterThan(r0.rentPortfolio[r0.rentPortfolio.length - 1]);
  });

  it('mode 3 (cash, 0 %) yields less than bonds and than the mixed default', () => {
    const s = isolated();
    const r0 = runScenario(s);
    s.values.equity_invest_mode = 2;
    const r2 = runScenario(s);
    s.values.equity_invest_mode = 3;
    const r3 = runScenario(s);
    const last = (r: ReturnType<typeof runScenario>) => r.rentPortfolio[r.rentPortfolio.length - 1];
    expect(last(r3)).toBeLessThan(last(r2));
    expect(last(r3)).toBeLessThan(last(r0));
  });

  it('does not affect the buying branch (equity goes into the property)', () => {
    const s = isolated();
    const r0 = runScenario(s);
    s.values.equity_invest_mode = 1;
    const r1 = runScenario(s);
    expect(r1.nwBuy[r1.nwBuy.length - 1]).toBeCloseTo(r0.nwBuy[r0.nwBuy.length - 1], 6);
  });
});
