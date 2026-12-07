# Roadmap v4 — Shrink the app (code reduction)

Written 2026-12 after v3 completed (input UX rework + de-duplication, all items
done). Motivation: after 2a-2f the two UI entry files have grown past the point
where changes merge-hazard each other — `src/ui/Results.tsx` (36 KB, 851 lines)
and `src/App.tsx` (29 KB, ~640 lines) — and `src/styles.css` (32 KB) carries
rules orphaned by the MC-tab removal (2d), the run-bar rework (2e) and the old
dock removal.

One theme: **reduce code by splitting and deleting, not by adding
abstractions.** Every item is a pure move or a deletion unless stated
otherwise; DE/EN output stays byte-identical (tests assert on it).

Read `.agents/instructions/ui.md` before touching UI files. The "How to
execute" rules from v3 still apply verbatim: invariants win over steps; full
gate (`npx tsc --noEmit`, `npx vitest run`, `npm run build`,
`npx playwright test`) before every commit; one item per commit, mark
`(Done YYYY-MM: …)` in the same commit; i18n: every user-visible string as a
DE/EN pair, English is the test language; pushes happen from the user's
machine; `plan/` stays gitignored; never commit personal data.

---

## Priority 1 — Split App.tsx (~640 → ~250 lines)

### 1a. Extract `src/ui/app-strings.tsx` (the STR table) — (Done 2026-12: extracted verbatim as app-strings.tsx; .tsx because the assumptions entries hold JSX)

The 60+ key `STR` table including the two `assumptions` JSX fragments is
~130 lines that have nothing to do with app logic; every string change re-opens
the biggest file in the app.

**Steps:**
1. New `src/ui/app-strings.ts`: move the whole `const STR = { de: {…}, en: {…}
   } as const` block verbatim, `export const STR = … as const;`. `jsx:
   react-jsx` means no React import is needed for the assumptions fragments —
   add one only if tsc demands it.
2. `App.tsx`: `import { STR } from './ui/app-strings'`; delete the block.
   `const t = STR[lang]` stays as-is.

**Done when:** App.tsx contains no `STR = {` definition; English output
byte-identical (existing tests assert on it); full gate green.

### 1b. Extract `src/ui/useScenarios.ts` hook — (Done 2026-12)

savedNames, preset naming (the `__local:` prefix juggling in
`applyPresetByName` / `openSaveModal` / `confirmSaveScenario` /
`deleteSavedOne` / `executeConfirmedAction`), load, clear-all, and the
compare-selection logic are hand-rolled in App and entangled with toast and
modal state.

**Steps:**
1. New `src/ui/useScenarios.ts` returning
   `{ preset, savedNames, compareName, compareResult, onPreset, save, deleteOne,
   clearAll, load, setCompareName }`; toasts and modal open/close stay call-in
   props (`onToast`, `onApplied`) so the hook stays UI-shell free.
2. `App.tsx` keeps only the two modal-open booleans and wires the hook to the
   Toolbar and compare column.
3. Reuse `applyState` for every state apply (preset load, scenario load,
   compare selection) — one funnel.

**Done when:** no `localStorageNames()` / `__local:` string handling remains
in App.tsx; smoke test unchanged; full gate green.

### 1c. Extract `src/ui/useMcRun.ts` hook — (Done 2026-12: getState() callback variant, worker terminated on unmount)

workerRef, runId, `getWorker`, `runMc`, `cancelMc`, progress/error handling
(~90 lines) are self-contained MC plumbing.

**Steps:**
1. New `src/ui/useMcRun.ts` returning
   `{ running, mcProgress, runMc, cancelMc }`; inputs: get state via a ref the
   hook owns or accept a `getState()` callback (decide in-review, one way only).
2. App keeps `mcOn`, `mcRuns`, `seed` (they drive the RunsBar UI) and the
   combined `run()` wrapper from 2e.

**Done when:** App.tsx has no `new Worker` / `postMessage` code; MC path
covered by the existing RunsBar unit tests, still green; full gate green.

### 1d. Move the warnings to the engine — (Done 2026-12)

`sonderWarning` and `paymentWarning` are pure engine math (`loanAmountFor`,
LTV surcharge, annuity interest floor) living in App as `useMemo`. Engine rules
belong in `src/engine/`, where they are unit-testable and reusable.

**Steps:**
1. New `src/engine/warnings.ts`: `sondertiligungWarning(state)` and
   `paymentModeWarning(state)` as pure functions returning the same shapes
   (`{ extra, cap, capPct }` / `{ interestOnly, mp }` or null).
2. Unit tests pinning both boundary cases (just-over-cap, payment ≤ interest).
3. App: replace the two `useMemo`s with calls to the new functions.

**Done when:** App.tsx contains no `ltvSurchargePct` / annuity math; new unit
tests green; full gate green.

### 1e. Extract `src/ui/AppModals.tsx` — (Done 2026-12)

The four `<Modal>`s (save, share link, confirm, error) repeat the same shell,
`.modal-stack` and `.modal-actions` markup four times.

**Steps:**
1. New `src/ui/AppModals.tsx` exporting `SaveModal`, `ShareModal`,
   `ConfirmModal`, `ErrorModal`; a small internal `ModalActions` fragment for
   the shared button row. The confirm modal takes title/body/action-label/
   destructive flag; the error modal collapses into it if trivial.
2. App renders the four components and keeps only the open-state booleans.

**Done when:** App.tsx contains no `<Modal>` import; markup and
`data-testid`s (if any) unchanged; full gate + e2e green.

---

## Priority 2 — Split Results.tsx (851 lines)

### 2a. Extract `src/ui/results-strings.ts` — (Done 2026-12)

The STR table is ~240 lines (lines 27-262) — the single biggest block in the
file. Pure move, same pattern as 1a.

**Done when:** Results.tsx has no `STR = {`; chart labels byte-identical; full
gate green.

### 2b. Per-chart files (one commit each) — (Done 2026-12: all five moved in one commit, shared.tsx for palette/Stat/DataTable/column specs)

`MonteCarloResults`, `FanChart`, `DataTable`, `AmortizationSection`,
`DriversCard`, `RawDataTable` and `Stat` already exist as separate functions
inside Results.tsx. Move each to `src/ui/charts/<Name>.tsx` verbatim (no
logic, prop, or class changes), starting with the biggest. Update imports; no
re-export shim left behind.

**Done when:** Results.tsx is a composition shell only (<300 lines); smoke +
results tests green; full gate green.

### 2c. Data-driven chart list (Done 2026-12: ChartSpec + generic ChartCard; spec builders in charts/CumCostChart.tsx and charts/SensitivityChart.tsx take lang, note field carries the sens baseline paragraph)

The six `<Plot>` call sites become entries in a typed config array rendered by
one generic `ChartCard` (continuing the `chart-layout.ts` pattern from v3
1b). Only after 2b, so each chart is a unit.

**Done when:** `grep -c '<Plot' src/ui/Results.tsx` is 0 (call sites live in
`src/ui/charts/`); charts visually unchanged in both themes; e2e green.

---

## Priority 3 — CSS sweep

### 3a. Dead-CSS cleanup in `styles.css` (Done 2026-12: 6 orphan class rules + their media-query variants and 5 unused custom properties removed, 32.5→31 KB; mantine-* overrides kept — runtime classes)

32 KB accumulated across the MC-tab removal (v3 2d), the run-bar rework (v3
2e) and the old dock removal.

**Steps:**
1. Extract every class selector from `styles.css`; grep each against
   `src/**` and `index.html`; delete the orphans (and their media queries).
2. Watch for dynamically composed classes (`tab-panel-${key}`,
   `col-${view}`); whitelist those before deleting.
3. Verify one mobile and one desktop screenshot of Inputs + Results before and
   after.

**Done when:** zero unused selectors (manual sweep documented in the commit
body); no visual diff in the screenshots; full gate + e2e green.

---

## Explicit non-goals (unchanged from v3)

- No backend, accounts, or telemetry/analytics — everything stays in the
  browser.
- No "you should buy" recommendation: the app presents scenarios and leaves
  the decision to the user (the not-financial-advice disclaimer exists).
- No foreign-market tax models: German-law specific by design
  (Abgeltungsteuer, § 23 EStG, Grunderwerbsteuer) — generalize only if the
  tax model becomes parameterized, never by special-casing.
- No new i18n framework: the STR-table pattern stays, even at this file size.

## Archive (done — context only, do not re-open)

- **Roadmap v3 (2026-11 → 2026-12, fully completed):** Priority 1
  de-duplication foundations — param-registry helpers (`MAIN_GROUPS`,
  `defVisible`, `paramIsOn`, `setParamOn` in `engine/params.ts`),
  chart-layout factory (`ui/chart-layout.ts`), DE/EN ternary extraction to
  STR tables, shared `ParamRow` primitives, `ui/csv.ts`. Priority 2 input UX
  rework — `tier` field (9 essentials), essentials card
  (`EssentialsForm.tsx`), tab consolidation 8 → 4 (`FORM_GROUPS`), Monte
  Carlo inline (🎲 chips, MC tab removed), one run flow (▶ Run + ± Randomness),
  guidance states (`buyvsrent.touched` / `.ran`). Item details with numbers
  live in the git history of this file.
- **Roadmap v2 (2025-08 → 2026-11, fully completed):** mobile-first UI
  redesign (Priority 1); engine realism 2a-2f (repayment shapes, Disagio,
  Vorabpauschale, Bereitstellungszinsen, energy classes, couple mode); quality
  3a-3c (Playwright e2e in CI, share-link compression, chart a11y); product
  4a-4d (print one-pager, sliders, scenario comparison, PWA); long-term 5a
  (App.tsx split) and 5b (Plotly decision: **kept** — lazy 1.41 MB gzip chunk,
  SW-cached; revisit only if a lightweight lib covers all six chart types).
- v1 items (formatting helpers, paramform tests, vendor split, DE/EN toggle,
  sondertilgung cap, accessible HelpTip, ErrorBoundary, engine invariants
  tests, CI test job, city presets, Mantine merge).
