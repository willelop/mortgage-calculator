# Roadmap v9 — Flow correction (sidebar nav + profile-reactive wizard)

Plan: `plans/ui-flow-correction-plan.md` (approved 2026-12-19). One mental
model: pick a mode → enter data → read live results → optionally run MC.

- **C1 (Done, e49bf70):** mode selector (Simple/Standard/Full) on the Inputs
  page head, reusing engine FEATURE_PROFILES.
- **C2a (Done, b285a2c, nano):** `src/ui/wizard-steps.ts` — step sets per
  profile + DE/EN/ES labels.
- **C2b (Done, f20fa37):** Wizard reads `currentProfile(state)`; Simple = 5
  steps, Standard = 6, Expert = hint + full-form button.
- **C3a (Done, adfc824):** persistent 5-destination nav (side-nav desktop /
  bottom-nav mobile) replaces the Inputs/Results tabs; new MC/Compare/
  Scenarios sections; `useMcRun.onDone(kind)` navigates per run kind.
- **C3b:** nav CSS shipped with C3a (`.app-shell`/`.side-nav`/`.bottom-nav`).
- **C4 (Done, 10ff525):** live recompute (~300 ms debounce) on every edit;
  runs bar is MC-only (± Randomness switch removed).
- **C5 (Done, e99c35b):** toolbar consolidated to 🧭/language/theme/⚙/⋯ menu
  (large model — handler wiring is state-flow-adjacent).
- **C6 (Done):** test/e2e migration done incrementally in C3a–C5; nav e2e
  spec added (see commit history).

---

# Roadmap v8 — Guided wizard

Written 2026-12-19. Plan: `plans/wizard-implementation-plan.md`. A modal
wizard walks first-time users through the 5 essential steps (property →
financing → renting → investing → review & run) and lands on the results tab.
No engine changes; reuses `ValueBox` rows; strings in DE/EN/ES; theme-safe CSS.
Model split: core (Wizard.tsx + App/Toolbar wiring + unit test) on the large
model, e2e spec + wizard CSS on a nano sub-session in its own worktree.

### 8a. Wizard core (Done 2026-12: ec9c46c — src/ui/Wizard.tsx, App.tsx wiring, Toolbar 🧭 button, auto-open once for fresh sessions via buyvsrent.wizardSeen, wizard.test.tsx 2 tests)

### 8b. Wizard e2e spec + CSS (Done 2026-12: d29d9b8 by nano sub-session f7a909f1 — e2e/wizard.spec.ts 4 tests green on desktop+mobile, .wizard-* CSS variables only; smoke/mobile specs got a wizardSeen suppressor because the auto-open modal otherwise intercepts their Run click)

---

# Roadmap v7 — Performance, test hardening & small-model workflow

Written 2026-12-19 after a full status assessment (all gates green: `tsc`,
174 unit tests, production build). Findings: the engine and UI are healthy;
the biggest remaining win is **bundle weight** (the lazy Plotly chunk was
4.7 MB min / 1.4 MB gzip), plus codifying how small models may work in this
repo. The rent-growth-mode plan in `plans/` turned out to be **already
implemented** (commit 08e23ef, pinned by scenario-level tests) — verified, not
redone.

Rules from v4–v6 still apply verbatim: invariants win over steps; full gate
(`npx tsc --noEmit`, `npx vitest run`, `npm run build`) before every commit;
one item per commit, mark `(Done YYYY-MM: …)` in the same commit; DE/EN/ES
stay symmetric; pushes happen from the user's machine; `plan/` stays
gitignored; never commit personal data.

---

## Priority 1 — Performance (bundle weight)

### 1a. Swap the full Plotly dist for the cartesian bundle (Done 2026-12: chart chunk 4,674 → 1,385 kB min, gzip 1,407 → 470 kB; plotly.js-cartesian-dist-min@^2.35.3 replaces plotly.js-dist-min; import + module shim updated in Plot.tsx / plotly-shim.d.ts)

The app only uses `scatter`, `bar`, `histogram` and `line` traces (audited via
grep over `src/ui/charts/`) — all included in `plotly.js-cartesian-dist-min`
(1.3 MB min vs 4.7 MB for `plotly.js-dist-min`). The chunk was already lazy
(v2 5b), so this shrinks the lazy-loaded chart payload by ~70 %.

**Steps (done):**

1. `npm install plotly.js-cartesian-dist-min@^2.35.2 && npm uninstall plotly.js-dist-min`
   (keep the major on the v2 line the project already uses).
2. `src/ui/Plot.tsx` — dynamic import switched to
   `import('plotly.js-cartesian-dist-min')`.
3. `src/plotly-shim.d.ts` — module declaration renamed to match.
4. Verify the build output chunk name/size and that the full gate stays green.

**Done when:** build shows the ~1.4 MB `plotly-cartesian.min-*.js` chunk; all
tests pass untouched; no other file references the old package.

---

## Priority 2 — Model correctness: rent growth mode (verified done, no change)

`plans/rent-growth-mode-implementation-plan.md` is **already implemented**
(commit 08e23ef): fixed-rate mode applies the configured rate exactly every
year with no hidden per-year rent shock; MC draws an enrolled `rent_increase`
once per run; linked mode follows the inflation path. Pinned by the
"rent growth mode" describe-block in `simulate.test.ts`. Assessment confirmed
this — do not re-open.

---

## Priority 3 — Test hardening (Done 2026-12: monte-carlo.test.ts 11 → 14 tests)

- `drawValue` had no **triangular** coverage — added symmetric-mode and
  skewed-mode inverse-CDF tests plus extreme-z bounds.
- Added an MC-level pin that an enrolled `rent_increase` in fixed mode is
  drawn **once per run** (varies across seeds); within-run constancy stays
  pinned at scenario level in `simulate.test.ts`.

---

## Priority 4 — Small-model workflow (Done 2026-12: `.agents/instructions/small-models.md` + pointer in root AGENTS.md)

New instruction file defining what nano/flash models may do alone (pure
refactors, test-only changes, i18n strings, CSS cleanup, equivalent-API
dependency swaps, docs), what they must never do (engine math, new/removed
params, worker contract, CI/auth, history rewrites), and the mandatory
full-gate checklist before every commit. Rationale: route mechanical volume to
cheap models, reserve large models for the financial core and adversarial
review.

---

## Priority 5 — Calculation audit 2026-12-19 (Done 2026-12: mortgage/invest/simulate/MC re-derived against closed forms; all identities exact)

Audit verdict: annuity schedule, follow-up re-anchoring, LTV bands, Disagio
IRR, net-worth identities (with/without sale), Vorabpauschale, lognormal
shocks, rent-growth fixed mode — all verified numerically correct.

- **Fixed:** §23 sale-tax gain base now subtracts transaction costs
  (`saleValue − price − transactionCosts`, commit a5e9d43; default 5-y sale
  tax 28,571 € → 11,994 €). Regression tests in simulate.test.ts.
- **Documented, not changed:** pre-10-y §23 gains are taxed at the flat
  capital-gains rate (legally: personal income-tax rate) — disclosure added to
  the `capital_gains_tax_before_10y` help in EN/DE/ES by a nano sub-session
  (branch `vibe/capital-gains-tax-disclosure`, merged as 915112e).
- Minor known edges (not reachable via UI defaults): withdrawal gross-up in
  `flow()` ignores the remaining Sparerpauschbetrag (conservative);
  `effectiveMonthlyPayment` shows the draw-phase payment when
  `draw_months > 0`; linear tilgung shape does not re-anchor principal at the
  fixed-period end.

## Backlog (not scheduled; pick when needed)

- Wire `npx playwright test` into the local pre-commit gate alongside the unit gate.
- Evaluate React 19 / Vite 6 upgrade (keep the Node 24 CI pin — do not downgrade).
- Break-even annotation in the net-worth chart (carried over from v6 backlog).
- JSON export/import of a full configuration (carried over from v6 backlog).

## Archive

- **Roadmap v6 (2026-12, fully completed):** feature profiles & code structure — see below.

---

# Roadmap v6 — Feature profiles & code structure

Written 2026-12 after a code review that followed the fully completed v5
(engine correctness & insight). The engine and UI are in good shape (163 unit
tests + 8 Playwright e2e, all v5 items done); this pass is about **usability
of the feature-toggle surface** and **two structural refactors** the review
identified:

1. The `Preset` type already supports `on?: Record<string, boolean>` and
   `applyPreset()` merges it — but no preset uses it. The plumbing for
   "presets of enabled fields" exists and is unused.
2. The toggle surface is small and profile-friendly: 8 `kind: 'switch'`
   params + ~14 toggleable params (6 of them "advanced extras", 2 default-off).
   Users must flip them one by one; there is no "model depth" concept.
3. `simulate.ts` (583 lines) holds a ~400-line `runScenario()` — the last big
   single function in the codebase. `state-io.ts` (391 lines) mixes
   save/share/localStorage/presets.

Read `.agents/instructions/engine.md` before touching engine files and
`.agents/instructions/ui.md` before touching UI files. The "How to execute"
rules from v4/v5 still apply verbatim: invariants win over steps; full gate
(`npx tsc --noEmit`, `npx vitest run`, `npm run build`, `npx playwright test`)
before every commit; one item per commit, mark `(Done YYYY-MM: …)` in the same
commit; DE/EN output stays symmetric (English is the test language); pushes
happen from the user's machine; `plan/` stays gitignored; never commit
personal data.

---

## Priority 1 — Feature profiles (presets of enabled fields)

### 1a. Model-depth feature profiles: Simple / Standard / Full detail (Done 2026-12: applyFeatureProfile/currentProfile/FEATURE_PROFILES in params.ts, SegmentedControl in the Options menu head, profiles.test.ts 6 tests)

Add a **profile** concept: one select applies a whole on/off configuration to
the feature switches. Three profiles (metadata lives in the engine, so tests
can pin it):

| Key | Label (EN / DE) | Meaning |
|---|---|---|
| `simple` | Simple / Einfach | Registry-default on-state with the 6 "advanced extras" forced off — the fewest fields, honest baseline retained |
| `standard` | Standard / Standard | Exactly the registry defaults (`defaultOn ?? true`; switches: `default !== 0`) |
| `full` | Full detail / Alle Merkmale | Every toggleable param and every switch on |

The "advanced extras" (`SIMPLE_OFF` set): `sondertilgung_pct`,
`sondertilgung_eur`, `kaution_yield_pct`, `rent_upfront_costs`,
`maintenance_lump_amount`, `hausgeld_annual`.
Deliberately NOT off in Simple: the default-on switches
(`vorabpauschale`, `freed_cash_invested`, `sell_at_horizon`,
`capital_gains_tax_before_10y`, `energy_upkeep`, `ltv_rate_surcharge`) — they
are part of the honest baseline, and `freed_cash_invested: off` actively
biases the comparison (the engine already warns about it).

**Steps:**

1. `src/engine/params.ts` — after `setParamOn()`, add:
   - `export type ProfileKey = 'simple' | 'standard' | 'full';`
   - `const SIMPLE_OFF = new Set([...the six keys above...]);`
   - `export const FEATURE_PROFILES: { key: ProfileKey; icon: string; label: string; labelDe: string }[]`
     — `simple` 🧭 "Simple"/"Einfach", `standard` ⚙️ "Standard", `full` 🧩
     "Full detail"/"Alle Merkmale". (UI metadata here so engine tests can pin it.)
   - `export function applyFeatureProfile(state: ParamState, key: ProfileKey): ParamState`
     — iterate `PARAM_DEFS`; skip defs with `toggleable === false && kind !== 'switch'`
     (always-on, no menu entry). For the rest compute the target on-state and
     apply it via `setParamOn(state, def, target)` (it already handles switch
     vs toggleable in one place):
     - `standard` → `def.kind === 'switch' ? def.default !== 0 : (def.defaultOn ?? true)`
     - `full` → `true`
     - `simple` → `def.kind === 'switch' ? def.default !== 0 : !(SIMPLE_OFF.has(def.key))`
     Note: profiles set on-state only; **values are never touched** (a disabled
     param keeps its value, per the existing `num()` semantics).
   - `export function currentProfile(state: ParamState): ProfileKey | 'custom'`
     — for each candidate key in order `['standard', 'simple', 'full']`, run
     `applyFeatureProfile(state, key)` and compare `paramIsOn(state, d)` vs
     `paramIsOn(applied, d)` over the profiled defs; return the first match,
     else `'custom'`. (`standard` matches any state that equals the defaults,
     so a hand-toggled state is `custom`, not silently re-labelled.)
2. `src/ui/OptionsMenu.tsx` — in the panel head, under the title row, add a
   Mantine `SegmentedControl` (full width, `size="xs"`):
   - data = `FEATURE_PROFILES` mapped to `{ value: key, label: \`${icon} ${lang==='de'?labelDe:label}\` }`,
     plus when `currentProfile(state) === 'custom'` a fourth entry
     `{ value: 'custom', label: '✳️ Custom'/'✳️ Individuell', disabled: true }`
     so the drifted state is visibly labelled.
   - `value={currentProfile(state)}`, `onChange={(k) => onChange(applyFeatureProfile(state, k as ProfileKey))}`.
   Keep the existing on/off checkbox list below untouched.
3. Tests — new `src/engine/__tests__/profiles.test.ts`:
   - `defaultState()` → `currentProfile === 'standard'`.
   - `full`: every profiled def has `paramIsOn === true` after applying.
   - `simple`: the six `SIMPLE_OFF` keys are off; `vorabpauschale`,
     `freed_cash_invested`, `sell_at_horizon` remain on; round-trip
     `currentProfile(applyFeatureProfile(defaultState(), 'simple')) === 'simple'`.
   - Toggle one switch off from the default → `currentProfile === 'custom'`.
   - Profiles don't change values: `runScenario(applyFeatureProfile(state, 'standard'))`
     deep-equals `runScenario(state)` for a default state AND for a state with
     several toggles flipped (profiles only rearrange on-state; `standard`
     applying to an already-default state must be a no-op result-wise).
4. Optional cheap e2e (extend an existing Playwright spec): open Options,
   click the "Full detail" segment, assert the count in the Options button
   becomes `total/total`.

**Done when:** the profile select appears in the Options menu and switching
profiles visibly enables/disables whole sets of fields; `runScenario(defaultState())`
is byte-identical to before (invariants tests pass untouched); full gate green.

### 1b. Scenario presets gain on-state (and fix the condo preset) (Done 2026-12: condo preset enables hausgeld_annual via on:; audit test pins no preset leaves a set value dead)

`applyPreset()` already merges `p.on`, but no preset sets it. There is one
live inconsistency: **"Starter flat — 350 k€ condo"** sets
`hausgeld_annual: 2400` while Hausgeld is default-off — the value is dead
(`num()` returns 0) and the preset doesn't model what its description promises.

**Steps:**

1. `src/engine/state-io.ts` — add `on: { hausgeld_annual: true }` to the
   "Starter flat — 350 k€ condo" preset.
2. Audit the other presets for the same pattern (a value set for a param that
   is default-off: `maintenance_lump_amount`, `hausgeld_annual`,
   `kaution_yield_pct` are the candidates) — fix any further hits the same way.
3. Test in `state-io.test.ts`: applying the condo preset yields
   `paramIsOn(hausgeld_annual) === true` and `num(state, 'hausgeld_annual') === 2400`.

**Done when:** the condo preset actually charges Hausgeld; preset audit recorded
in the commit body; full gate green.

---

## Priority 2 — Structure (pure refactors, byte-identical results)

### 2a. Split `runScenario()` into phase helpers (Done 2026-12: initCtx/runYearBlock/finishScenario over a shared SimCtx; runScenario is 4 lines; all 171 tests pass with zero expectation changes)

`simulate.ts` is 583 lines with `runScenario()` alone ~400 lines (setup,
year loop mixing buy/rent/common concerns, terminal & drivers). Split it
file-locally, exports unchanged:

1. Extract a file-local `SimCtx` interface holding the mutable per-simulation
   state (portfolios, kaution, cumulators, warnings input…).
2. Extract named helpers, each taking the ctx: `initCtx()` (setup:
   transaction costs, loan, t0 net worth), `buyYear(ctx, year, shocks)`,
   `rentYear(ctx, year, shocks)`, `finish(ctx)` (terminal sale, drivers,
   warnings, follow-up stats). `runScenario()` becomes: init → loop
   { buyYear; rentYear } → finish.
3. **No behavior change**: every helper is a pure move of existing code (same
   statements, same order). The invariants/realism/simulate test suites pin the
   numbers — they must pass UNTOUCHED.
4. Update the structure section of `.agents/instructions/engine.md` (one
   sentence on the phase layout).

**Done when:** `runScenario()` is ≤ ~60 lines; all tests pass with zero
expectation changes; full gate green.

### 2b. Split presets out of `state-io.ts` (Done 2026-12: Preset/PRESETS/presetName/presetDescription/applyPreset moved to engine/presets.ts; importers + tests updated, no re-export layer)

1. Move `Preset`, `PRESETS`, `presetName()`, `presetDescription()`,
   `applyPreset()` into a new `src/engine/presets.ts`.
2. `state-io.ts` re-exports them (`export * from './presets'`) so existing
   imports keep working; then update the direct importers (`useScenarios.ts`,
   `Toolbar.tsx`, and any test importing presets) to import from `./presets`
   / `../engine/presets` and drop the re-export.
3. Test imports updated; no test logic changes.

**Done when:** `state-io.ts` holds only encode/decode/localStorage concerns;
full gate green.

---

## Priority 3 — Backlog (not scheduled; pick when needed)

- **JSON export/import of a full configuration** — share link exists, but a
  downloadable/importable file is handy for advisor conversations and keeping
  scenario variants. Reuse the share-link payload format.
- **Monte-Carlo awareness of the follow-up period** — the post-fixation
  payment (v5.1 follow-up feature) is deterministic in MC; consider varying
  the follow-up rate instead of keeping the nominal one.
- **Group-level quick actions in the Options menu** — "all on / all off" per
  group, next to the profile select.
- **Break-even annotation in the net-worth chart** — `breakEvenYear` exists in
  the engine and the Drivers card; a vertical marker in NetWorthChart would
  make it visible where users look first.

## Explicit non-goals

- No new engine parameters and no change to default parameter values in this
  pass (profiles rearrange on-state only).
- No UI framework or chart-library change.
- Profiles do not hide always-on params and do not touch the Essentials card
  structure.
- No rental-property / landlord view (standing decision).

## Archive (done — context only, do not re-open)

- **Roadmap v5 (2026-12, fully completed):** engine audit follow-ups — 1a
  Vorabpauschale raises the cost basis (tax bug), 1b Kaution top-ups out of the
  cum-cost series, 1c Bereitstellungszinsen surfaced (key number + raw-table
  column), 1d Disagio effective rate excludes Sondertilgung (IRR on a
  Sondertilgung-free re-run), 2a renter-depleted warning, 2b switch rows in the
  sensitivity tornado, 3a optional Kaution yield param, 3b help-text accuracy
  notes. Plus the direct user request "amortization after the fixed period":
  follow-up payment + implied tilgung stats, fixation-year chart marker,
  amortization extended to full loan term.
- **Roadmap v4 (2026-12, fully completed):** shrink the app — 1a–1e split
  App.tsx (app-strings, useScenarios, useMcRun, engine/warnings, AppModals),
  2a–2c split Results.tsx (results-strings, per-chart files under ui/charts/,
  ChartSpec + generic ChartCard), 3a dead-CSS sweep (styles.css 32.5 → 31 KB,
  6 orphan class rules + 5 unused custom properties removed). Plus the
  follow-up dedup commits: shared equity/disagio/base64url helpers (engine)
  and local-storage helpers, ToolbarButton/ToolbarSelect, AppModal shell,
  McEditor min/max loop (UI).
- **Roadmap v3 (2026-11 → 2026-12, fully completed):** de-duplication
  foundations (param-registry helpers, chart-layout factory, DE/EN ternary
  extraction, shared ParamRow primitives, ui/csv.ts) and input UX rework
  (essentials card with `tier` field, tab consolidation 8 → 4, MC inline 🎲
  chips, one run flow, guidance states).
- **Roadmap v2 (2025-08 → 2026-11, fully completed):** mobile-first UI
  redesign; engine realism 2a-2f (repayment shapes, Disagio, Vorabpauschale,
  Bereitstellungszinsen, energy classes, couple mode); quality 3a-3c
  (Playwright e2e in CI, share-link compression, chart a11y); product 4a-4d
  (print one-pager, sliders, scenario comparison, PWA); 5a App.tsx split;
  5b Plotly decision (kept — lazy 1.41 MB gzip chunk, SW-cached).
- v1 items (formatting helpers, paramform tests, vendor split, DE/EN toggle,
  sondertilgung cap, accessible HelpTip, ErrorBoundary, engine invariants
  tests, CI test job, city presets, Mantine merge).
