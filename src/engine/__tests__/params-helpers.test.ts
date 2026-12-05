import { describe, expect, it } from 'vitest';
import {
  defVisible,
  defaultState,
  GROUP_ICONS,
  GROUP_LABELS,
  GROUP_ORDER,
  MAIN_GROUPS,
  PARAM_DEFS,
  PARAM_MAP,
  paramIsOn,
  setParamOn,
  type Group,
  type ParamDef,
} from '../params';

const def = (key: string): ParamDef => {
  const d = PARAM_MAP[key];
  if (!d) throw new Error(`missing test param: ${key}`);
  return d;
};

describe('essential tier (roadmap 2a)', () => {
  it('marks exactly the 9 essential params', () => {
    const essential = PARAM_DEFS.filter((d) => d.tier === 'essential').map((d) => d.key);
    expect(essential).toEqual([
      'horizon_years',
      'property_price',
      'equity',
      'fixed_rate',
      'fixed_years',
      'tilgung_mode',
      'monthly_payment',
      'rent_cold',
      'expected_return_stocks',
    ]);
  });

  it('every essential param key exists in PARAM_MAP', () => {
    for (const d of PARAM_DEFS) {
      if (d.tier === 'essential') expect(PARAM_MAP[d.key]).toBe(d);
    }
  });
});

describe('group metadata', () => {
  it('MAIN_GROUPS is GROUP_ORDER without correlations', () => {
    expect(MAIN_GROUPS).toEqual(GROUP_ORDER.filter((g) => g !== 'correlations'));
    expect(MAIN_GROUPS).not.toContain('correlations');
  });

  it('every group has a label and a non-default icon', () => {
    for (const g of GROUP_ORDER as Group[]) {
      expect(GROUP_LABELS[g]).toBeTruthy();
      expect(GROUP_ICONS[g]).toBeTruthy();
      expect(GROUP_ICONS[g]).not.toBe('•');
    }
  });
});

describe('defVisible', () => {
  it('returns true when there is no visibleWhen', () => {
    const d = def('property_price'); // toggleable: false, no visibleWhen
    expect(d.visibleWhen).toBeUndefined();
    expect(defVisible(d, {})).toBe(true);
  });

  it('evaluates visibleWhen against the given values', () => {
    const d = def('monthly_payment'); // visible only in payment mode
    expect(defVisible(d, { tilgung_mode: 0 })).toBe(false);
    expect(defVisible(d, { tilgung_mode: 1 })).toBe(true);
  });
});

describe('paramIsOn', () => {
  it('switches read values[key]', () => {
    const d = def('vorabpauschale'); // switch
    const s = defaultState();
    expect(paramIsOn(s, d)).toBe(true);
    expect(paramIsOn({ ...s, values: { ...s.values, vorabpauschale: 0 } }, d)).toBe(false);
  });

  it('toggleables read on[key] with defaultOn fallback', () => {
    const s = defaultState();
    // default-on toggleable
    const on = PARAM_DEFS.find((d) => d.toggleable !== false && d.kind !== 'switch' && (d.defaultOn ?? true));
    expect(on).toBeTruthy();
    expect(paramIsOn(s, on!)).toBe(true);
    // default-off toggleable, if one exists
    const off = PARAM_DEFS.find((d) => d.toggleable !== false && d.kind !== 'switch' && d.defaultOn === false);
    if (off) expect(paramIsOn(s, off)).toBe(false);
  });

  it('absent on[key] falls back to defaultOn ?? true', () => {
    const d = def('ltv_rate_surcharge'); // toggleable
    const s: ReturnType<typeof defaultState> = { values: {}, on: {}, mc: {} };
    expect(paramIsOn(s, d)).toBe(d.defaultOn ?? true);
  });
});

describe('setParamOn', () => {
  it('switches write values[key] as 1/0', () => {
    const d = def('couple_mode'); // switch, default off
    const s = defaultState();
    const next = setParamOn(s, d, true);
    expect(next.values.couple_mode).toBe(1);
    expect(paramIsOn(next, d)).toBe(true);
    const back = setParamOn(next, d, false);
    expect(back.values.couple_mode).toBe(0);
  });

  it('toggleables write on[key]', () => {
    const d = def('hausgeld_annual'); // toggleable (defaultOn: false)
    const s = defaultState();
    const next = setParamOn(s, d, true);
    expect(next.on.hausgeld_annual).toBe(true);
    expect(paramIsOn(next, d)).toBe(true);
    const back = setParamOn(next, d, false);
    expect(back.on.hausgeld_annual).toBe(false);
    expect(paramIsOn(back, d)).toBe(false);
  });

  it('does not mutate the input state', () => {
    const d = def('couple_mode');
    const s = defaultState();
    const before = { values: { ...s.values }, on: { ...s.on }, mc: { ...s.mc } };
    setParamOn(s, d, true);
    setParamOn(s, d, false);
    expect(s.values).toEqual(before.values);
    expect(s.on).toEqual(before.on);
    expect(s.mc).toEqual(before.mc);
  });
});
