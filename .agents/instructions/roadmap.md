# Roadmap v5 — Engine correctness & insight

Written 2026-12 after a full engine audit (simulate.ts, mortgage.ts, invest.ts,
monte-carlo.ts, sensitivity.ts, warnings.ts) that followed the completed v4
code-reduction pass. Motivation: the mechanics are sound (default-scenario
numbers verified against hand calculation: payment, t0 net worth, rent totals,
Restschuld), but the audit found **one real tax bug, two accounting
inconsistencies and two places where the engine computes something the user
never sees**. v5 is therefore small and surgical: fix what is wrong, surface
what is hidden, and add the two cheap insight features the engine already
makes possible.

Read `.agents/instructions/engine.md` before touching engine files. The
"How to execute" rules from v4 still apply verbatim: invariants win over
steps; full gate (`npx tsc --noEmit`, `npx vitest run`, `npm run build`,
`npx playwright test`) before every commit; one item per commit, mark
`(Done YYYY-MM: …)` in the same commit; DE/EN output stays symmetric
(English is the test language); pushes happen from the user's machine;
`plan/` stays gitignored; never commit personal data.

---

## Priority 1 — Correctness fixes (each with a failing-first test)

### 1a. Vorabpauschale must raise the cost basis (bug) (Done 2026-12: basis += vorab in vorabpauschaleTax; default scenario rent terminal 709 987 → 748 498 €, buy unchanged — drift on record)

`invest.ts` `vorabpauschaleTax()` deducts the tax from `p.value` but leaves
`p.basis` untouched. Under § 18 InvStG the Vorabpauschale is treated as
reinvested: the steuerlicher Anschaffungswert increases by the Vorabpauschale
amount, so those gains must NOT be taxed again at liquidation. Today they are
— verified numerically: portfolio 100 k → 111.5 k, Vorabpauschale tax ~330 €,
liquidation tax still computed on the full gain. Small per year, but it
compounds over a 25-year horizon and biases both branches (the bigger
portfolio is over-taxed more).

**Steps:**
1. In `vorabpauschaleTax()`: after deducting the tax, add the taxable Vorabpauschale
   amount (`vorab`, not the tax) to `p.basis`. Keep the value deduction as is.
2. New test in `invest.test.ts`: run 2 growth years with `vorabpauschaleTax`
   applied between them; assert `payableTax()` after the Vorabpauschale is
   strictly smaller than without it, and equals the tax on the gain that was
   never pre-taxed. Assert `basis > initial` after the Vorabpauschale.
3. Check `realism.test.ts` / `invariants.test.ts` for numbers that shift; update
   expectations only where the old number encoded the double taxation.

**Done when:** the new test proves the basis raise; full gate green; a
default-scenario terminal diff is re-printed in the commit body so the drift
is on record.

### 1b. Kaution is not a cost — stop counting top-ups in the cum-cost series (Done 2026-12: kautionDelta no longer added to cumRent; kautionTopUps removed; test asserts rent = spend only and kaution asset still tracked)

The Kaution (3× cold rent, refundable deposit) is an asset: it sits in
`nwRent` and comes back at move-out. Yet `simulate.ts` adds every Kaution
top-up (`kautionDelta > 0`) to `rentCumCost`, while the initial deposit is
NOT in the series — so the "cumulative cost of staying" chart mixes a
refundable transfer into a cost series, inconsistently (a rent decrease even
*reduces* cumRent again). Magnitude is small (~3 k€ over 25 y in the default
scenario) but the semantics are wrong and the raw table makes it visible.

**Steps:**
1. In the year block of `runScenario()`: remove the `cumRent += kautionDelta`
   line (keep `flow(rentPortfolio, -kautionDelta)` — the cash still moves,
   and keep `kautionTopUps` for the drivers if referenced).
2. Audit `drivers.rentPaidTotal` (= `cumRent`): after the fix it is "rent +
   Nebenkosten paid", matching its doc comment — update the comment if needed.
3. Update `realism.test.ts` / `simulate.test.ts` expectations that encoded the
   top-ups; the cum-cost chart and raw table need no code change.
4. `results-strings.ts`: if any description mentions "incl. Kaution", drop it.

**Done when:** `rentCumCost` changes only with actual housing spend; tests
state the Kaution exclusion explicitly; full gate green.

### 1c. Surface the Bereitstellungszinsen (commitment interest) (Done 2026-12: totalCommitment on ScenarioResult + key-number Stat when > 0, commitment column in the amortization table/CSV, germanAnnuityPayment deleted)

`mortgageSchedule()` computes `commitment[]`, `totalCommitment` and
`paidUntil` — none of them is read outside mortgage.ts (verified by grep).
Users who set `draw_months > 0` pay real money that appears nowhere: it is
inside `payment[]` (so inside cumBuy) but never broken out, so the staged-
draw scenario looks cheaper to set up than it is.

**Steps:**
1. `ScenarioResult` gains `totalCommitment: number` (pass through from the
   mortgage result).
2. Results key numbers (`Results.tsx` + `results-strings.ts` DE/EN): a new
   `Stat`, only rendered when `totalCommitment > 0` — same pattern as
   `restschuldAtFixation`.
3. `RawDataTable` / `RAW_COLS`: add a "commitment (EUR)" column to the yearly
   buy table (yearly sum of the monthly slices; requires passing the mortgage
   result or a per-year commitment array into the raw-table spec — follow the
   existing `TableCol` pattern, extending `ScenarioResult` with a
   `commitmentByYear: number[]` is acceptable if cleaner).
4. While there: `germanAnnuityPayment()` in mortgage.ts is used only by tests —
   either delete it and its test, or leave with a `/** test helper */` note;
   prefer deletion.
5. Tests: `mortgage.test.ts` already covers the draw phase; add an assertion
   that `totalCommitment` flows into `ScenarioResult`.

**Done when:** a staged-draw default scenario shows the commitment interest in
the key numbers and the raw table; grep shows no unused `commitment` plumbing;
full gate green.

### 1d. Disagio effective rate must exclude Sondertilgung (Done 2026-12: IRR basis is a Sondertilgung-free re-run of the schedule; invariance test added)

`simulate.ts` computes `effectiveFixedRatePct` via IRR over `payment[0]` and
`restschuldAtFixation` — but `restschuldAtFixation` reflects Sondertilgung
payments. With a Sondertilgung active, the displayed "effective rate"
conflates the Disagio effect with voluntary extra repayments (higher Restschuld
reduction ⇒ distorted IRR).

**Steps:**
1. Run a second `mortgageSchedule` with `sondertilgungPct: 0,
   sondertilgungEur: 0` when `disagioPct > 0 && shapeNum === 0` (cheap, once
   per scenario) and compute the IRR from that schedule's `payment[0]` and
   balance at fixation.
2. Document in the `effectiveFixedRatePct` doc comment that it is the
   Disagio-only effective rate.
3. Test: same state with and without Sondertilgung must yield the SAME
   `effectiveFixedRatePct` (that is the point); existing disagio tests keep
   passing or are updated to the no-sonder basis.

**Done when:** the new invariance test passes; full gate green.

---

## Priority 2 — Insight the engine already enables

### 2a. Warn when the renter's savings run dry (Done 2026-12: renterDepletedYear on ScenarioResult, tracked in the freed-cash flow; warning wired through engine/warnings.ts → Warnings.tsx with DE/EN text)

`flow()` / `withdrawGross()` silently cap withdrawals at the portfolio value:
a renter whose savings can't cover the cost difference just stops saving
(`rentPortfolio` floors at 0) with no signal. Net worth keeps looking fine
while the model quietly assumes external income. This materially changes the
buy-vs-rent answer in tight-cashflow scenarios.

**Steps:**
1. In `simulate.ts`, track whether `rentPortfolio.value` ever hit ~0 while a
   negative `d` (rent more expensive than owning) needed funding.
2. Add `renterDepletedYear: number | null` to `ScenarioResult` (first year it
   happened; null otherwise).
3. New warning in `engine/warnings.ts` (same shape as `sondertilgungWarning`)
   → `Warnings.tsx` DE/EN message: "Ab Jahr X reichen die Ersparnisse nicht
   mehr, um die Mietdifferenz zu zahlen — das Modell nimmt anderes Einkommen
   an." / EN equivalent.
4. Test: a state with tiny capital, high rent and `freed_cash_invested` on →
   warning fires; default state → null.

**Done when:** the warning appears in the UI for a constructed tight scenario
(e2e or component test); full gate green.

### 2b. Sensitivity tornado: include the feature switches (Done 2026-12: switch rows as on→off flips with baseDiff as the nominal side; muted grey bars + localized suffix in the chart)

`sensitivityAnalysis()` skips `kind === 'switch'` params, so the biggest
binary levers — `sell_at_horizon`, `freed_cash_invested`,
`rent_increase_linked_to_inflation`, `vorabpauschale` — never appear in the
tornado, although flipping them moves the terminal diff by six figures.

**Steps:**
1. For each currently-enabled switch (respecting `paramIsOn`), add two rows:
   off and on (diff with the switch false vs true; skip the state that is
   already nominal — i.e. report only the *flip* impact, labeled "off → on"
   / "on → off" in the row label).
2. `SensitivityRow` gains `kind: 'numeric' | 'switch'`; `SensitivityChart`
   renders switch rows with a distinct muted bar color and a localized
   "(ein/aus)" suffix so the two row types are tellable apart.
3. Tests: a known switch (e.g. `sell_at_horizon` on a gain-heavy state)
   produces a row whose impact equals |diff(on) − diff(off)|; numeric rows
   unchanged.

**Done when:** the tornado shows switch rows; the chart stays readable
(height formula `rows.length * 34` already scales); full gate green.

---

## Priority 3 — Small accuracy polish

### 3a. Optional Kaution yield (Done 2026-12: registry entry (EN/DE, 🏦, mcable) + compounding deposit asset in simulate; yield-0 default byte-identical; legacy-decode test added)

The Kaution sits in a bank account in most German contracts (often ~0.1–1 %).
Model it as a toggleable param `kaution_yield_pct` (default 0, group rent,
mcable) growing the kaution asset yearly; the yield lands in the renter's
pocket at move-out (add to nwRent terminal if still renting — keep it simple:
compound into `kautionValue`, spent from the kaution accounting, no tax).
Follows the add-new-parameter skill: registry entry, engine handling, visibleWhen
rent side, help text DE/EN, test.

**Done when:** default scenario unchanged (yield 0); yield 2 % shifts
`nwRent` terminal up by the compounded kaution interest; full gate green.

### 3b. Help-text accuracy notes (no engine change) (Done 2026-12: makler help corrected to the 50/50 split (was buyer-only — outdated), sondertilgung help documents the December application and typical 5 % cap; both EN+DE)

1. `makler_rate` help: mention the post-2020 50/50 buyer/seller split (buyer
   typically pays ~1.785 % of the 3.57 %) so users don't double-count.
2. `sondertilgung_pct` help: note that Sondertilgung is usually only allowed
   annually and often excluded in the first years (related to 1d's finding
   that the cap check assumes annual application in December — already
   modeled; just document).
3. Both texts in params.ts EN + params-de.ts DE, keeping the existing
   KEEP-IN-SYNC comment discipline.

**Done when:** texts updated in both languages; paramform tests still pass.

---

## Explicit non-goals (unchanged)

- No new chart types; no Plotly replacement (v2 5b decision stands).
- No rental-property / landlord view; this stays a self-occupancy decision tool.
- No adjustment of default parameter values in this pass (1a/1b shift results
  slightly — that is the point — but defaults stay).

## Archive (done — context only, do not re-open)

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
