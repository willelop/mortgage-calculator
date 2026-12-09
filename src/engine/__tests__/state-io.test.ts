import { describe, expect, it } from 'vitest';
import {
  encodeState, decodeState, encodeStateAsync, decodeStateAsync,
} from '../state-io';
import { applyPreset, PRESETS } from '../presets';
import { defaultState, PARAM_DEFS, paramIsOn, num } from '../params';

describe('state-io — share codes (roadmap 3b)', () => {
  it('plain codes round-trip values, switches and MC specs', () => {
    const s = defaultState();
    s.values.property_price = 777_777;
    s.on['freed_cash_invested'] = false;
    s.mc['fixed_rate'] = { enabled: true, dist: 'normal', min: 2, max: 6 };
    const back = decodeState(encodeState(s));
    expect(back).toBeTruthy();
    expect(back!.values.property_price).toBe(777_777);
    expect(back!.on['freed_cash_invested']).toBe(false);
    expect(back!.mc['fixed_rate']?.enabled).toBe(true);
    expect(back!.mc['fixed_rate']?.dist).toBe('normal');
  });

  it('long states are compressed (z. prefix) and round-trip through the async path', async () => {
    const s = defaultState();
    // inflate the payload: enable MC specs for every parameter
    for (const key of Object.keys(s.values)) {
      s.mc[key] = { enabled: true, dist: 'uniform', min: 0, max: 100 };
    }
    const plain = encodeState(s);
    const compact = await encodeStateAsync(s);
    expect(compact.startsWith('z.')).toBe(true);      // > 1500 chars → compressed
    expect(compact.length).toBeLessThan(plain.length); // deflate pays off
    const back = await decodeStateAsync(compact);
    expect(back).toBeTruthy();
    expect(back!.values.property_price).toBe(s.values.property_price);
    expect(back!.mc['fixed_rate']?.enabled).toBe(true);
  });

  it('short states stay plain and load through both decoders', async () => {
    // a minimal payload — the full default state is already beyond the threshold
    const s = defaultState();
    s.values = { equity: 123_456 };
    s.on = {};
    s.mc = {};
    const code = await encodeStateAsync(s);
    expect(code.startsWith('z.')).toBe(false); // below threshold → plain
    expect(decodeState(code)!.values.equity).toBe(123_456);
    expect((await decodeStateAsync(code))!.values.equity).toBe(123_456);
  });

  it('old plain links keep loading (backward compatibility)', () => {
    const s = defaultState();
    s.values.fixed_rate = 4.25;
    expect(decodeState(encodeState(s))!.values.fixed_rate).toBe(4.25);
    // garbage → null, never a throw
    expect(decodeState('!!!not-base64!!!')).toBeNull();
    expect(decodeState('z.!!!not-base64!!!')).toBeNull();
  });

  it('a payload saved before the dp_from_* params existed decodes to the defaults (0)', () => {
    // hand-built payload without the new keys, as an old share link would carry
    const legacy = { v: { property_price: 600_000, fixed_rate: 3.8 }, o: {}, m: {} };
    const blob = btoa(JSON.stringify(legacy)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const back = decodeState(blob);
    expect(back).toBeTruthy();
    expect(back!.values.property_price).toBe(600_000);
    expect(back!.values.dp_from_stocks).toBe(0); // default: pro-rata split
    expect(back!.values.dp_from_bonds).toBe(0);
  });

  it('a payload saved before kaution_yield_pct existed decodes to the default (0, roadmap v5 3a)', () => {
    const legacy = { v: { rent_cold: 1400 }, o: {}, m: {} };
    const blob = btoa(JSON.stringify(legacy)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const back = decodeState(blob);
    expect(back).toBeTruthy();
    expect(back!.values.rent_cold).toBe(1400);
    expect(back!.values.kaution_yield_pct).toBe(0);
  });

  it('a payload saved when rent growth mode was a 0/1 switch keeps the selected mode', () => {
    // the mode became a two-choice select, but the key and its 0/1 encoding are unchanged
    const legacy = { v: { rent_increase_linked_to_inflation: 1, rent_increase: 3.5 }, o: {}, m: {} };
    const blob = btoa(JSON.stringify(legacy)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const back = decodeState(blob);
    expect(back).toBeTruthy();
    expect(back!.values.rent_increase_linked_to_inflation).toBe(1); // still linked
    expect(back!.values.rent_increase).toBe(3.5); // value preserved for switching back
  });
});

describe('state-io — preset on-state (roadmap v6 1b)', () => {
  it('the condo preset enables the Hausgeld it promises', () => {
    const s = applyPreset(defaultState(), PRESETS.find((p) => p.name.includes('condo'))!);
    const hausgeld = PARAM_DEFS.find((d) => d.key === 'hausgeld_annual')!;
    expect(paramIsOn(s, hausgeld)).toBe(true);
    expect(num(s, 'hausgeld_annual')).toBe(2400);
  });

  it('no preset sets a value for a param that stays disabled', () => {
    const deadKeys = ['hausgeld_annual', 'maintenance_lump_amount', 'kaution_yield_pct'];
    for (const p of PRESETS) {
      const s = applyPreset(defaultState(), p);
      for (const key of deadKeys) {
        if (p.values[key] === undefined) continue;
        const d = PARAM_DEFS.find((x) => x.key === key)!;
        expect(paramIsOn(s, d), `${p.name}: ${key}`).toBe(true);
      }
    }
  });
});
