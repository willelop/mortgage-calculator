import { describe, expect, it } from 'vitest';
import { PARAM_DEFS } from '../params';
import { itLabelsForTest } from '../params-it';

/** Drift guard: a new/renamed PARAM_DEFS key must come with an Italian entry,
 *  otherwise helpOf() silently falls back to English for Italian users. */
describe('params-it drift guard', () => {
  it('every PARAM_DEFS key has an Italian label/help entry', () => {
    const it = itLabelsForTest();
    const missing = PARAM_DEFS.filter((d) => !it[d.key]);
    expect(missing, `params missing an Italian entry: ${missing.map((d) => d.key).join(', ')}`).toEqual([]);
  });

  it('every PARAM_DEFS key has non-empty Italian help text', () => {
    const it = itLabelsForTest();
    const empty = PARAM_DEFS.filter((d) => !(it[d.key]?.help ?? '').trim());
    expect(empty, `params with empty Italian help: ${empty.map((d) => d.key).join(', ')}`).toEqual([]);
  });

  it('has no orphan Italian entries for removed parameters', () => {
    const it = itLabelsForTest();
    const keys = new Set(PARAM_DEFS.map((d) => d.key));
    const orphans = Object.keys(it).filter((k) => !keys.has(k));
    expect(orphans, `orphan Italian entries: ${orphans.join(', ')}`).toEqual([]);
  });
});
