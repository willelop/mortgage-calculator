import { describe, expect, it } from 'vitest';
import { defaultState } from '../params';
import { runScenario, loanAmountFor, YearlyShocks } from '../simulate';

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

  it('the Disagio effective rate is independent of Sondertilgung (roadmap v5 1d)', () => {
    // Sondertilgung amortizes faster (smaller Restschuld at the end of the
    // fixed period) but must NOT distort the displayed effective rate, which
    // isolates the Disagio effect.
    const withSonder = defaultState();
    withSonder.values.disagio_pct = 2;
    withSonder.values.sondertilgung_pct = 5;
    const withoutSonder = defaultState();
    withoutSonder.values.disagio_pct = 2;

    const a = runScenario(withSonder);
    const b = runScenario(withoutSonder);
    // sanity: the schedules really differ…
    expect(a.restschuldAtFixation).toBeLessThan(b.restschuldAtFixation);
    // …but the effective rate does not
    expect(a.effectiveFixedRatePct).toBeCloseTo(b.effectiveFixedRatePct, 6);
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

  it('kaution is included in the rent branch at t=0; rent starts from the same wealth as buying', () => {
    const s = defaultState();
    const res = runScenario(s);
    const kaution = 3 * s.values.rent_cold;
    // both branches start from the same liquid wealth = max(capital, equity);
    // the rent branch keeps all of it except the renting upfront costs
    const wealth = Math.max(
      s.values.capital_stocks + s.values.capital_bonds,
      s.values.equity,
    );
    expect(res.nwRent[0]).toBeCloseTo(wealth - s.values.rent_upfront_costs, 4);
    expect(res.kautionValue[0]).toBeCloseTo(kaution, 4);
    // the buy branch is behind by exactly the friction costs at t=0
    expect(res.nwBuy[0]).toBeCloseTo(wealth - res.transactionCosts, 0);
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

  it('commitment interest flows into ScenarioResult (staged draw, roadmap v5 1c)', () => {
    const s = defaultState();
    s.values.draw_months = 12;
    s.values.bereitstellung_pct = 3;
    const res = runScenario(s);
    expect(res.totalCommitment).toBeGreaterThan(0);
    // the amortization rows carry the per-year slices, summing to the total
    const amortSum = res.amortization.reduce((acc, r) => acc + (r.commitment ?? 0), 0);
    expect(amortSum).toBeCloseTo(res.totalCommitment, 4);
    // and without a staged draw there is none
    expect(runScenario(defaultState()).totalCommitment).toBe(0);
  });

  it('flags the year the renter’s savings run dry (roadmap v5 2a)', () => {
    // buy a cheap home outright (no loan, no recurring costs), pay high rent:
    // the renter burns the 100 k€ − kaution − relocation portfolio at ~5 k€/mo
    const s = defaultState();
    s.values.property_price = 100_000;
    s.values.equity = 100_000;
    s.values.rent_cold = 5_000;
    s.values.capital_stocks = 0;
    s.values.capital_bonds = 0;
    s.values.nebenkosten_monthly = 0;
    for (const k of ['grunderwerbsteuer_rate', 'notary_rate', 'grundbuch_rate', 'makler_rate', 'renovation_budget',
      'grundsteuer_annual', 'building_insurance_annual', 'hausgeld_annual'] as const) {
      s.values[k] = 0;
    }
    const res = runScenario(s);
    expect(res.loanAmount).toBe(0);
    expect(res.renterDepletedYear).not.toBeNull();
    // 85 k€ (100 k − 15 k kaution − 3 k relocation) at ~5 k€/month ≈ 17 months
    expect(res.renterDepletedYear!).toBeLessThanOrEqual(3);
    // and never for the default scenario (renting is cheaper there)
    expect(runScenario(defaultState()).renterDepletedYear).toBeNull();
  });

  it('kaution yield grows the deposit asset, not the cost series (roadmap v5 3a)', () => {
    const withYield = defaultState();
    withYield.values.kaution_yield_pct = 2;
    const plain = runScenario(defaultState());
    const res = runScenario(withYield);

    // the asset compounds: kautionValue[end] > plain 3× rent
    const H = res.horizon;
    expect(res.kautionValue[H]).toBeGreaterThan(plain.kautionValue[H]);
    // exact accumulation: year by year, interest on target + prior interest
    let acc = 0;
    let kaution = 3 * defaultState().values.rent_cold;
    const g = 1 + defaultState().values.rent_increase / 100;
    for (let y = 1; y <= H; y++) {
      kaution = 3 * defaultState().values.rent_cold * Math.pow(g, y);
      acc = acc * 1.02 + kaution * 0.02;
      expect(res.kautionValue[y]).toBeCloseTo(kaution + acc, 4);
    }
    // net worth benefits by exactly the accumulated interest …
    expect(res.nwRent[H] - plain.nwRent[H]).toBeCloseTo(acc, 4);
    // … while the cost series is untouched (a return is not a cost)
    expect(res.rentCumCost).toEqual(plain.rentCumCost);
    // default (yield 0) reproduces the plain kaution path
    expect(plain.kautionValue[H]).toBeCloseTo(3 * defaultState().values.rent_cold * Math.pow(g, H), 4);
  });

  it('follow-up financing: payment, implied tilgung and full-term rows (roadmap v5.1)', () => {
    const res = runScenario(defaultState()); // fixed 10 y, term 30 y, horizon 25 y
    // the amortization extends to the full loan term; the loan is repaid there
    expect(res.amortization.length).toBe(30);
    expect(res.amortization[29].balanceEnd).toBeLessThan(1);
    // net-worth series stay horizon-sized
    expect(res.nwBuy).toHaveLength(26);
    // follow-up payment = the re-anchored monthly rate of year 11
    const y11 = res.amortization[10];
    expect(res.followupPayment).toBeCloseTo(y11.payment / 12, 4);
    // implied tilgung: (payment − interest) / original loan, annualized
    expect(res.followupTilgungPct).toBeCloseTo(((y11.payment - y11.interest) / res.loanAmount) * 100, 4);
    // totalInterest stays a horizon total (25 y), not the extended schedule
    const horizonInterest = res.amortization.slice(0, 25).reduce((a, r) => a + r.interest, 0);
    expect(res.totalInterest).toBeCloseTo(horizonInterest, 4);
    // no follow-up when the fixed period outlasts the loan
    const s2 = defaultState();
    s2.values.fixed_years = 35;
    expect(runScenario(s2).followupPayment).toBeNull();
  });
});

describe('dp_from_stocks / dp_from_bonds — custom down-payment origin', () => {
  /** A scenario where the buy branch keeps an invested remainder (equity far
   *  above price + costs) and no monthly cash flows distort the comparison. */
  const isolated = () => {
    const s = defaultState();
    s.values.rent_cold = 0;
    s.values.nebenkosten_monthly = 0;
    s.values.rent_upfront_costs = 0;
    s.values.property_price = 100_000; // cheap purchase → big invested remainder
    s.values.equity = 500_000;
    for (const k of ['grunderwerbsteuer_rate', 'notary_rate', 'grundbuch_rate', 'makler_rate', 'renovation_budget', 'grundsteuer_annual', 'building_insurance_annual', 'hausgeld_annual', 'maintenance_rate', 'energy_upkeep']) {
      s.values[k] = 0;
      if (s.on[k] !== undefined) s.on[k] = false;
    }
    return s;
  };
  const last = (r: ReturnType<typeof runScenario>, k: 'nwBuy' | 'nwRent' | 'rentPortfolio') =>
    r[k][r[k].length - 1];

  it('amounts of 0 (default) keep the pro-rata portfolio mix', () => {
    const s = isolated();
    const rDefault = runScenario(s);
    // an explicit pro-rata split (40k/15k holdings → 72.7 % stocks) must agree
    s.values.dp_from_stocks = Math.round(500_000 * (40_000 / 55_000));
    s.values.dp_from_bonds = 500_000 - s.values.dp_from_stocks;
    const rExplicit = runScenario(s);
    expect(last(rExplicit, 'nwBuy')).toBeCloseTo(last(rDefault, 'nwBuy'), 0);
    expect(last(rExplicit, 'nwRent')).toBeCloseTo(last(rDefault, 'nwRent'), 0);
  });

  it('stocks-funded down payment raises the invested remainder vs bonds-funded', () => {
    const s = isolated();
    s.values.dp_from_stocks = 500_000;
    const rStocks = runScenario(s);
    s.values.dp_from_stocks = 0;
    s.values.dp_from_bonds = 500_000;
    const rBonds = runScenario(s);
    expect(last(rStocks, 'nwBuy')).toBeGreaterThan(last(rBonds, 'nwBuy'));
  });

  it('the renting branch is unchanged by the split (the pool earns its own mix)', () => {
    const s = isolated();
    const rDefault = runScenario(s);
    s.values.dp_from_stocks = 40_000;
    s.values.dp_from_bonds = 15_000;
    const rCustom = runScenario(s);
    expect(last(rCustom, 'rentPortfolio')).toBeCloseTo(last(rDefault, 'rentPortfolio'), 4);
  });

  it('amounts are clamped to the holdings and the equity', () => {
    const s = isolated();
    s.values.dp_from_stocks = 900_000; // > capital_stocks (40k) and > equity
    s.values.dp_from_bonds = 900_000;  // > capital_bonds (15k)
    const res = runScenario(s); // must not throw or produce NaN
    expect(Number.isFinite(last(res, 'nwBuy'))).toBe(true);
  });
});

describe('rent growth mode — fixed rate vs inflation-linked', () => {
  const base = () => {
    const s = defaultState();
    s.values.horizon_years = 10;
    s.values.nebenkosten_monthly = 0; // isolate the rent component (it is inflation-indexed)
    return s;
  };
  const shocksOf = (zi: number): YearlyShocks => ({
    stocks: new Array(10).fill(0),
    property: new Array(10).fill(0),
    inflation: new Array(10).fill(zi),
    bonds: new Array(10).fill(0),
  });

  it('fixed mode: the rate applies exactly every year — no hidden inflation-shock rent randomness', () => {
    const calm = runScenario(base());
    const shocked = runScenario(base(), shocksOf(1.5)); // strong yearly inflation shocks
    // nebenkosten follows shocked inflation in both runs; the RENT component
    // must be identical now that the hard-coded rent shock is gone.
    expect(shocked.rentCumCost).toEqual(calm.rentCumCost);
  });

  it('linked mode: rent follows the inflation path, including Monte-Carlo shocks', () => {
    const s = base();
    s.values.rent_increase_linked_to_inflation = 1;
    const calm = runScenario(s);
    const shocked = runScenario(s, shocksOf(1.5));
    expect(shocked.rentCumCost).not.toEqual(calm.rentCumCost);
  });

  it('fixed mode compounds rent by exactly the configured rate (deterministic)', () => {
    const s = base();
    s.values.nebenkosten_monthly = 0; // (already zeroed in base)
    s.values.rent_cold = 1000;
    s.values.rent_increase = 2; // 2 % p.a.
    const res = runScenario(s);

    // rentCumCost is housing spend only — the refundable Kaution (an asset,
    // tracked in kautionValue) is excluded, including its growth top-ups
    // (roadmap v5 1b).
    const g = 1.02;
    let cum = 0;
    for (let y = 1; y <= 10; y++) {
      cum += 12 * 1000 * Math.pow(g, y);
      expect(res.rentCumCost[y]).toBeCloseTo(cum, 6);
    }
    // the kaution asset still tracks 3× the grown cold rent
    expect(res.kautionValue[10]).toBeCloseTo(3 * 1000 * Math.pow(g, 10), 6);
  });

  it('linked deterministic mode uses inflation, not the fixed-rate input', () => {
    const linked = base();
    linked.values.rent_increase_linked_to_inflation = 1;
    linked.values.rent_increase = 8; // must be ignored in linked mode
    linked.values.inflation = 2;
    const fixedAtInflation = base();
    fixedAtInflation.values.inflation = 2;
    const fixedTooHigh = base();
    fixedTooHigh.values.rent_increase = 8;
    fixedTooHigh.values.inflation = 2;
    expect(runScenario(linked).rentCumCost).toEqual(runScenario(fixedAtInflation).rentCumCost);
    expect(runScenario(linked).rentCumCost).not.toEqual(runScenario(fixedTooHigh).rentCumCost);
  });
});

describe('§23 EStG sale tax — gain base includes transaction costs (audit 2026-12-19)', () => {
  const saleSetup = () => {
    const s = defaultState();
    s.values.horizon_years = 5; // sold before the 10-year exemption
    s.values.capital_gains_tax_before_10y = 1;
    s.values.property_price = 500_000;
    s.values.property_appreciation = 4; // sale value = 500k × 1.04^5
    s.values.selling_costs_rate = 0;
    return s;
  };

  it('taxes sale price − price − transaction costs, not price only', () => {
    const res = runScenario(saleSetup());
    const saleValue = 500_000 * Math.pow(1.04, 5);
    const correctBase = saleValue - 500_000 - res.transactionCosts;
    const wrongBase = saleValue - 500_000;
    expect(res.drivers.saleTax).toBeCloseTo(correctBase * 0.26375, 2);
    expect(res.drivers.saleTax).not.toBeCloseTo(wrongBase * 0.26375, 0);
    // the tax actually reduces the terminal net worth (sale proceeds)
    const noTax = runScenario({ ...saleSetup(), values: { ...saleSetup().values, capital_gains_tax_before_10y: 0 } });
    expect(res.nwBuy[res.nwBuy.length - 1]).toBeCloseTo(
      noTax.nwBuy[noTax.nwBuy.length - 1] - res.drivers.saleTax, 4);
  });

  it('exempt after 10 years and when the toggle is off', () => {
    const s10 = saleSetup();
    s10.values.horizon_years = 10;
    expect(runScenario(s10).drivers.saleTax).toBe(0);
    const sOff = saleSetup();
    sOff.values.capital_gains_tax_before_10y = 0;
    expect(runScenario(sOff).drivers.saleTax).toBe(0);
  });
});
