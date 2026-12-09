import { describe, it, expect } from 'vitest';
import {
  defaultState, PARAM_DEFS, paramIsOn, setParamOn,
  applyFeatureProfile, currentProfile, FEATURE_PROFILES, ProfileKey,
} from '../params';
import { runScenario } from '../simulate';

/** Defs that appear in the Options menu (profiles only manage these). */
const profiled = PARAM_DEFS.filter((d) => d.toggleable !== false || d.kind === 'switch');

const SIMPLE_OFF = [
  'sondertilgung_pct', 'sondertilgung_eur', 'kaution_yield_pct',
  'rent_upfront_costs', 'maintenance_lump_amount', 'hausgeld_annual',
];

describe('feature profiles (roadmap v6 1a)', () => {
  it('default state is the standard profile', () => {
    expect(currentProfile(defaultState())).toBe('standard');
  });

  it('metadata has one entry per profile key with DE+EN labels', () => {
    expect(FEATURE_PROFILES.map((p) => p.key)).toEqual(['simple', 'standard', 'full']);
    for (const p of FEATURE_PROFILES) {
      expect(p.label.length).toBeGreaterThan(0);
      expect(p.labelDe.length).toBeGreaterThan(0);
    }
  });

  it('full turns every profiled param on', () => {
    const s = applyFeatureProfile(defaultState(), 'full');
    for (const d of profiled) expect(paramIsOn(s, d)).toBe(true);
    expect(currentProfile(s)).toBe('full');
  });

  it('simple keeps the honest baseline on and turns the advanced extras off', () => {
    const s = applyFeatureProfile(defaultState(), 'simple');
    for (const key of SIMPLE_OFF) {
      const d = PARAM_DEFS.find((x) => x.key === key)!;
      expect(paramIsOn(s, d)).toBe(false);
    }
    // default-on switches survive — they are part of the honest baseline
    for (const key of ['vorabpauschale', 'freed_cash_invested', 'sell_at_horizon']) {
      const d = PARAM_DEFS.find((x) => x.key === key)!;
      expect(paramIsOn(s, d)).toBe(true);
    }
    expect(currentProfile(s)).toBe('simple');
  });

  it('a hand-toggled state is custom', () => {
    const d = PARAM_DEFS.find((x) => x.key === 'sell_at_horizon')!;
    const s = setParamOn(defaultState(), d, false);
    expect(currentProfile(s)).toBe('custom');
  });

  it('profiles never touch values; standard on a default state is result-identical', () => {
    const base = defaultState();
    const a = runScenario(base);
    const last = a.nwBuy.length - 1;

    // standard == registry defaults → applying it to the default state changes nothing
    const std = runScenario(applyFeatureProfile(base, 'standard'));
    expect(std.totalInterest).toBeCloseTo(a.totalInterest, 6);
    expect(std.nwBuy[last]).toBeCloseTo(a.nwBuy[last], 6);
    expect(std.nwRent[last]).toBeCloseTo(a.nwRent[last], 6);

    // simple/full DO flip on-state (that is their point) but never change values
    for (const key of ['simple', 'full'] as ProfileKey[]) {
      const s = applyFeatureProfile(base, key);
      for (const d of PARAM_DEFS) {
        if (d.kind === 'switch') continue; // switches store their flag in values
        expect(s.values[d.key]).toBe(base.values[d.key]);
      }
      expect(runScenario(s)).toBeDefined();
    }
  });
});
