import { describe, expect, it } from 'vitest';
import { PARAM_DEFS } from '../params';
import { deLabelsForTest } from '../params-de';

/** Drift guard: a new/renamed PARAM_DEFS key must come with a German entry,
 *  otherwise helpOf() silently falls back to English for German users. */
describe('params-de drift guard', () => {
  it('every PARAM_DEFS key has a German label/help entry', () => {
    const de = deLabelsForTest();
    const missing = PARAM_DEFS.filter((d) => !de[d.key]);
    expect(missing, `params missing a German entry: ${missing.map((d) => d.key).join(', ')}`).toEqual([]);
  });

  it('every PARAM_DEFS key has non-empty German help text', () => {
    const de = deLabelsForTest();
    const empty = PARAM_DEFS.filter((d) => !(de[d.key]?.help ?? '').trim());
    expect(empty, `params with empty German help: ${empty.map((d) => d.key).join(', ')}`).toEqual([]);
  });

  it('has no orphan German entries for removed parameters', () => {
    const de = deLabelsForTest();
    const keys = new Set(PARAM_DEFS.map((d) => d.key));
    const orphans = Object.keys(de).filter((k) => !keys.has(k));
    expect(orphans, `orphan German entries: ${orphans.join(', ')}`).toEqual([]);
  });
});
