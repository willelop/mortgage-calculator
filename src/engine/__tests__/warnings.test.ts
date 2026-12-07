import { describe, expect, it } from 'vitest';
import { defaultState } from '../params';
import { sondertilgungWarning, paymentModeWarning } from '../warnings';

/** Boundary tests for the App warning math, now pure engine functions
 *  (roadmap v4 1d). Defaults: price 500k + 10.57 % costs + 10k renovation,
 *  equity 150k → loan ≈ 412,850 → LTV ≈ 0.826 → +0.6 pp → rate 4.1 %,
 *  interest-only ≈ 1,410.57 €/mo. */
describe('sondertilgungWarning', () => {
  it('is null when the Sondertilgung stays at or under the cap', () => {
    const s = defaultState(); // sondertilgung 0 = under the 5 % cap
    expect(sondertilgungWarning(s)).toBeNull();
  });

  it('is null when the cap check is switched off (cap value 0)', () => {
    const s = defaultState();
    s.values.sondertilgung_pct = 10; // way over any cap
    s.values.sondertilgung_cap_pct = 0; // toggleable:false — the check is off at 0
    expect(sondertilgungWarning(s)).toBeNull();
  });

  it('is null when there is no loan', () => {
    const s = defaultState();
    s.values.equity = 1_000_000; // covers price + costs + renovation
    s.values.sondertilgung_pct = 10;
    expect(sondertilgungWarning(s)).toBeNull();
  });

  it('warns when just over the cap (0.5 % tolerance, not float noise)', () => {
    const s = defaultState();
    s.values.sondertilgung_pct = 5.05; // ≈ 20,849 € vs cap ≈ 20,643 €
    const w = sondertilgungWarning(s);
    expect(w).not.toBeNull();
    expect(w!.capPct).toBe(5);
    expect(w!.extra).toBeGreaterThan(w!.cap);
  });

  it('does not warn exactly at the cap (within tolerance)', () => {
    const s = defaultState();
    s.values.sondertilgung_pct = 5; // exactly 5 % of the loan
    expect(sondertilgungWarning(s)).toBeNull();
  });
});

describe('paymentModeWarning', () => {
  const paymentState = () => {
    const s = defaultState();
    s.values.tilgung_mode = 1; // desired monthly payment
    s.values.tilgung_shape = 0; // annuity (the guarded shape)
    return s;
  };

  it('is null in Anfangstilgung mode (not applicable)', () => {
    const s = defaultState(); // tilgung_mode = 0
    s.values.monthly_payment = 1;
    expect(paymentModeWarning(s)).toBeNull();
  });

  it('is null for non-annuity shapes (grace is interest-only by design)', () => {
    const s = paymentState();
    s.values.tilgung_shape = 2; // grace
    s.values.monthly_payment = 1;
    expect(paymentModeWarning(s)).toBeNull();
  });

  it('warns when the payment only covers interest (loan never shrinks)', () => {
    const s = paymentState();
    s.values.monthly_payment = 1410; // ≤ interest-only ≈ 1,410.57
    const w = paymentModeWarning(s);
    expect(w).not.toBeNull();
    expect(w!.mp).toBe(1410);
    expect(w!.interestOnly).toBeCloseTo(1410.57, 1);
    expect(w!.mp).toBeLessThanOrEqual(w!.interestOnly * 1.0005);
  });

  it('is null when the payment amortizes (clearly above interest-only)', () => {
    const s = paymentState();
    s.values.monthly_payment = 1500;
    expect(paymentModeWarning(s)).toBeNull();
  });

  it('is null when there is no loan', () => {
    const s = paymentState();
    s.values.equity = 1_000_000;
    s.values.monthly_payment = 1;
    expect(paymentModeWarning(s)).toBeNull();
  });
});
