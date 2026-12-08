import { describe, expect, it } from 'vitest';
import { PARAM_DEFS } from '../params';
import { esLabelsForTest } from '../params-es';

/** Drift guard: a new/renamed PARAM_DEFS key must come with a Spanish entry,
 *  otherwise helpOf() silently falls back to English for Spanish users. */
describe('params-es drift guard', () => {
  it('every PARAM_DEFS key has a Spanish label/help entry', () => {
    const es = esLabelsForTest();
    const missing = PARAM_DEFS.filter((d) => !es[d.key]);
    expect(missing, `params missing a Spanish entry: ${missing.map((d) => d.key).join(', ')}`).toEqual([]);
  });

  it('every PARAM_DEFS key has non-empty Spanish help text', () => {
    const es = esLabelsForTest();
    const empty = PARAM_DEFS.filter((d) => !(es[d.key]?.help ?? '').trim());
    expect(empty, `params with empty Spanish help: ${empty.map((d) => d.key).join(', ')}`).toEqual([]);
  });

  it('has no orphan Spanish entries for removed parameters', () => {
    const es = esLabelsForTest();
    const keys = new Set(PARAM_DEFS.map((d) => d.key));
    const orphans = Object.keys(es).filter((k) => !keys.has(k));
    expect(orphans, `orphan Spanish entries: ${orphans.join(', ')}`).toEqual([]);
  });
});
