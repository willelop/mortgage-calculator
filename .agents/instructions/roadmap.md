# Roadmap v3 — Input UX ("what do I have to do?") & code health

Written 2026-11 after the mobile rework batch (v2 items all done — archive at
the bottom). Two priorities, **executed in this order**:

- **Priority 1 — foundations (de-duplication).** Small, mechanical extractions.
  They come first because the Priority-2 rework rebuilds the form; doing them
  after would re-duplicate the same logic into the new structure.
- **Priority 2 — input UX rework.** The form must make obvious what has to be
  entered and where randomness lives.

Read `.agents/instructions/ui.md` (and for 2a, `engine.md`) before touching the
areas. The "How to execute" rules from v2 still apply verbatim: invariants win
over steps; full gate (`npx tsc --noEmit`, `npx vitest run`, `npm run build`,
`npx playwright test`) before every commit; one item per commit, mark
`(Done YYYY-MM: …)` in the same commit; i18n: every user-visible string as a
DE/EN pair, English is the test language; pushes happen from the user's
machine; `plan/` stays gitignored; never commit personal data.

---

## Priority 1 — De-duplication foundations

### 1a. Centralize the param-registry helpers (prerequisite for all of Priority 2)

(Done 2026-11: `MAIN_GROUPS`, `GROUP_ICONS`, `defVisible()`, `paramIsOn()`
and `setParamOn()` in `engine/params.ts`; ParamForm/OptionsMenu local copies
deleted; Options group headers now carry the tab emojis. 10 tests in
`params-helpers.test.ts`; suite 112/112 + e2e green. Note: a concurrent
working-tree batch of phone-ergonomics work was committed separately first
(`49a8865`) so it would not be buried in this refactor; ParamForm carries its
NumericInput part alongside this change.)

The on/off logic and group metadata exist twice and have already drifted:

| Duplicate | Copies | Problem |
|---|---|---|
| `MAIN_GROUPS = GROUP_ORDER.filter(g => g !== 'correlations')` | `ParamForm.tsx`, `OptionsMenu.tsx` | a third consumer (essentials view, item 2a below) would copy it again |
| `isOn`/`isEnabled` (`switch → values[key] !== 0`, else `on[key] ?? defaultOn ?? true`) | `ParamForm.tsx` `isOn`, `OptionsMenu.tsx` `isEnabled` | identical semantics, two owners |
| write path | `ParamForm.set(key, {on})` vs `OptionsMenu.toggle()` | OptionsMenu special-cases switches; ParamForm does not — divergence risk |
| `visible` (`visibleWhen(values)`) | both files | same filter written twice |
| `GROUP_ICONS` (emoji per group) | `ParamForm.tsx` | OptionsMenu groups have no icons; tabs and menu can drift |

**Steps** (`src/engine/params.ts` + `params-de.ts`, then both UI files):

1. Add to `params.ts`, exported and unit-testable (engine module stays pure):
   - `MAIN_GROUPS: Group[]`,
   - `GROUP_ICONS: Record<Group, string>`,
   - `defVisible(def: ParamDef, values): boolean`,
   - `paramIsOn(state: ParamState, def: ParamDef): boolean`,
   - `setParamOn(state: ParamState, def: ParamDef, on: boolean): ParamState`
     (handles the switch-vs-toggleable difference in ONE place, immutable).
2. Unit tests in `src/engine/__tests__/params-helpers.test.ts`: switch on/off
   round-trip, `defaultOn` fallback (default-on and default-off params),
   `visibleWhen` hiding, immutability (input state not mutated).
3. Replace the local copies in `ParamForm.tsx` / `OptionsMenu.tsx`; delete the
   duplicated closures. The Options menu's "ein/aus" unit column and the
   form's dimming now read the same helper.
4. Add per-group icons to the Options menu groups (`GROUP_ICONS[g]`) so tabs
   and menu match visually.

**Done when:** no `MAIN_GROUPS`/`isOn`-style definitions remain in `src/ui/`;
new helper tests pass; suite count grows by the new tests; full gate green;
both UIs behave byte-identically to before (smoke test unchanged).

### 1b. Chart-layout factory (kill the repeated Plotly boilerplate)

(Done 2026-11: `src/ui/chart-layout.ts` — `chartLayout({xTitle, yTitle,
xTickFormat, yTickFormat, yTickSuffix, margin, bargap, hoverX, extra})` with
the hairline defaults (margin 70/20/10/50, horizontal legend, hovermode 'x')
plus `yearAxisTitle(lang)`. All six Results call sites converted; the
sensitivity chart keeps its wide left margin and no-hover via options.
`grep margin: { l: 70` = 0. Suite 112/112 + e2e green.)

Six `Plot` call sites in `Results.tsx` each repeat
`margin: { l: 70, r: 20, t: 10, b: 50 }, xaxis: { title: 'Jahr'/'Year' },
yaxis: { tickformat: ',.0f' }, legend: { orientation: 'h' }, hovermode: 'x'`
(4× identical margins alone).

**Steps:**

1. New `src/ui/chart-layout.ts`: `chartLayout(lang, opts: { xTitle?, yTitle?,
   yTickFormat?, margin?, bargap?, extra? })` returning the full layout object
   with the hairline defaults above; DE/EN axis titles as arguments.
2. Replace all six call sites in `Results.tsx` (and the histogram/fan-chart
   variants). `Plot.tsx` stays untouched (its compact-mode merging in
   `Plot.tsx` must keep winning — verify by re-running the mobile e2e).
3. No visual change intended; assert via existing tests only.

**Done when:** `grep -c "margin: { l: 70" src/ui/Results.tsx` is 0; the layout
object a call site produces is deep-equal to what it produced before (spot
check one chart in both themes); full gate + e2e green.

### 1c. Extract the inline DE/EN ternaries (mechanical, file by file)

(Done 2026-11: all six files converted to top-of-file `STR = { de, en }`
tables picked via `const t = STR[lang]`, function entries for interpolations,
JSX fragments for the assumptions list. Remaining `de ?` are non-string logic
only — locale codes, flag emoji, `labelOf` argument, `setLang`.
`grep -c "de ?"`: Results 1, App 1, Toolbar 1, PrintOnePager 1, RunsBar 0,
Warnings 0 (all non-string). Suite 112/112, build + e2e green. Deviation from
the plan: shipped as three commits grouped by file coupling instead of six.)

128 inline `de ? '…' : '…'` ternaries (Results 75, App 36, Toolbar 21,
PrintOnePager 18, RunsBar 18, Warnings 6). They bury the JSX logic and make
every string change a merge hazard.

**Steps (one commit per file, in this order — biggest first):**

1. Per component file, add a top-of-file `const STR = { de: {…}, en: {…} }`
   with named keys and pick it once: `const t = STR[lang]`. Strings with
   interpolation become `t.line(N)`-style functions or template helpers —
   keep it dead simple, no new i18n framework.
2. Convert the file's ternaries to `t.key`. **English output must stay
   byte-identical** (tests assert on it) and German must be carried over
   verbatim — this is a pure move, no rewording.
3. Order: `Results.tsx` → `App.tsx` → `Toolbar.tsx` → `RunsBar.tsx` →
   `PrintOnePager.tsx` → `Warnings.tsx`.

**Done when:** the migrated files contain no `de ?` ternaries for user-visible
strings (`grep -c "de ?" <file>` = 0 for ternary-strings; the `lang === 'de'`
*variable definition* stays); suite + e2e green after every file.

### 1d. Shared param-row primitives

(Done 2026-11: `src/ui/ParamRow.tsx` — `ParamLabelBits` (icon+label+HelpTip
fragment, callers keep their contractual wrappers), `ParamRow` (the
.param-box/.param-main shell with an optional `below` sub-block) and
`unitOf`. ValueBox, McRow and the Options-menu item rebuilt on them; markup
identical to before (fragments), contractual classes untouched. Suite
112/112 + e2e green.)

`ValueBox` (ParamForm), `McRow` (ParamForm) and the Options-menu item all
hand-roll the same row anatomy: icon + label + HelpTip + (value | toggle).
When item 2c below changes the row layout, it must change it once.

**Steps:**

1. In `src/ui/ParamRow.tsx`: export `ParamLabel({ def, lang })` (icon, label,
   HelpTip) and `ParamRow({ def, lang, children, className })` (the
   `.param-box` / `.param-main` shell with the contractual classes).
2. Rebuild `ValueBox`, `McRow` and the Options item on top of them.
3. Do NOT change markup/classes beyond factoring — `.help-tip`, `.param-box`,
   `.param-input select` are contractual.

**Done when:** `ParamForm.tsx` no longer contains the label anatomy twice;
smoke + paramform tests unchanged and green; e2e green.

### 1e. CSV export helpers (small)

(Done 2026-11: `toCsv(headers, rows)` extracted into `src/ui/csv.ts` as the
pure serializer (BOM + CRLF + `;` + quote-escaping); `downloadCsv` keeps only
the download plumbing and uses it. 4 unit tests pin the format incl. an
amortization-shaped row. Suite 116/116.)

`exportAmortCsv` and `exportAllCsv` in `Results.tsx` duplicate the
header/row/toFixed pattern. Extract `rowsToCsv(headers: string[],
rows: (string|number)[][])` into `src/ui/csv.ts` and keep the two export
functions as thin adapters (same filenames, same `;`-separator + BOM).

**Done when:** both exports produce byte-identical files for the default
state (assert once in a unit test); full gate green.

---

## Priority 2 — Input UX rework: "make it clear what needs to be done"

User-reported problem: with 8 tabs (7 groups + Monte Carlo), an Options menu
for on/off, MC enrollment on a separate tab and run controls in the bottom
bar, a new user cannot tell (a) what must be entered, (b) where a setting
lives, (c) what randomness does. Design decisions made here (do not re-litigate
per sub-item; note deviations in the commit body):

- **Essentials-first, not a wizard.** A wizard forces linear data entry and
  hides the model; a compact "Your situation" card plus progressive disclosure
  keeps everything reachable in one click. (Wizard rejected.)
- **Tab count: 8 → 4.** Tabs follow *the object you're describing* (property,
  loan, renting, investing), not internal engine groups.
- **Randomness moves next to its value.** The MC tab dies; each enrollable
  parameter gets a 🎲 affordance on its own row. One place per concern.

### 2a. `tier` field in the param registry (foundation) — **Done 2026-12: `tier` added, 9 params marked, exact-set unit test in `params-helpers.test.ts`**

**Steps:**

1. `src/engine/params.ts`: add `tier?: 'essential' | 'advanced'` to
   `ParamDef` (absent = advanced; `toggleable: false` stays independent).
2. Mark as **essential** (9): `horizon_years`, `property_price`, `equity`,
   `fixed_rate`, `fixed_years`, `tilgung_mode`, `monthly_payment`,
   `rent_cold`, `expected_return_stocks`. Add DE help lines if thin.
3. `params-de.ts`: nothing new unless a help line is added.

**Done when:** `PARAM_DEFS.filter(d => d.tier === 'essential').length === 9`
(unit test); no behavior change anywhere else; full gate green.

### 2b. "Your situation" essentials card — **Done 2026-12: `EssentialsForm.tsx` + shared `ValueBox.tsx` primitives, `buyvsrent.formView` persistence, fresh-session default = essentials card**

**Steps:**

1. New `src/ui/EssentialsForm.tsx`: one card titled
   "Your situation / Deine Situation", rendering the 9 essential params with
   the existing `ParamRow`/`ValueBox` primitives (1d) — same dimming, same
   sliders, no new input widget. Payment mode (`tilgung_mode`) swaps
   `initial_tilgung` for `monthly_payment` exactly as today (reuse the
   `visibleWhen` machinery — do not hand-code the swap).
2. Below it a quiet link-button "Show all inputs / Alle Eingaben zeigen"
   that mounts the full tabbed form (`ParamForm`) in place of the card;
   state persists across the switch (both stay mounted, `hidden` pattern
   from the main tabs — same mechanism, same tests).
3. `App.tsx`: Inputs column shows EssentialsForm by default for a fresh
   state (no autosave, no share link); if a saved/autosaved/share state
   exists, open the full form (returning users know their way). One
   `useState<'essentials' | 'full'>`, persisted in localStorage
   (`buyvsrent.formView`) so the choice sticks.
4. The card gets a one-line hint: "These 9 values are enough for a first
   result — press ▶ Run." (DE/EN pair).

**Done when:** fresh session shows the essentials card; "Show all inputs"
reveals the current tabs; editing a value in the card updates results
identically to the full form (unit test reuses `paramform.test.tsx`
patterns against EssentialsForm); autosave round-trip unaffected.

### 2c. Tab consolidation: 8 → 4 (after 1a, 2b exist) — **Done 2026-12: `FORM_GROUPS` in `params.ts` (4 tabs + MC until 2d), per-tab count badge dropped, coverage unit test added**

**Steps:**

1. `params.ts`: add `FORM_GROUPS: { key: string; icon: string; groups:
   Group[] }[]` — the single source of tab structure:
   1. `property` 🏠 = global + purchase + appreciation (the object + its
      costs + its value development),
   2. `financing` 🏦 = mortgage,
   3. `renting` 🔑 = rent,
   4. `investing` 📈 = invest.
   DE labels in `params-de.ts`. Keep `GROUP_ORDER` for the engine and
   Options menu; tabs derive from `FORM_GROUPS`.
2. `ParamForm.tsx`: render one tab per `FORM_GROUPS` entry (concatenated
   group params, registry order preserved); delete the old `SECTIONS`
   mapping and the `Section` type. The old per-group `count` badge becomes
   a per-tab count of *advanced* params shown — or drop it if it adds no
   value (decide in-review; dropping is fine).
3. `OptionsMenu.tsx`: keep its group headers as-is (`GROUP_ORDER`) —
   finer granularity in the menu is a feature, tabs are navigation.
4. Update `paramform.test.tsx` tab assertions (tab count/titles change);
   every panel stays mounted, `data-testid="tab-panel-<key>"` keys become
   the FORM_GROUPS keys.
5. Mobile: the single-line swipe behavior (e2e guard) is untouched — fewer
   tabs make it strictly easier.

**Done when:** 4 tabs render with icons; all parameters still reachable
(unit test: union of tab params = all non-correlation params); tests +
e2e green.

### 2d. Monte Carlo inline (kill the MC tab) — **Done 2026-12: 🎲 chip on every mcable row (ValueBox `withMc`), correlations in auto-opening `mc-details` card, `tab-panel-mc` removed**

**Steps:**

1. `ParamForm`: remove the `mc` section. Every `mcable` row gets a 🎲
   toggle chip (reuse the existing `.mc-toggle` pill) on its
   `ParamRow`; when enrolled, the distribution/min/max editors expand
   below the row exactly like today's `McRow` `.param-mc` block.
2. Correlations (the 4 `corr_*` params): a collapsed
   `<details className="mc-details">` card pinned at the bottom of the
   form — "🎲 Randomness / Zufallsannahmen: N of M parameters enrolled"
   (DE/EN) containing the correlation rows. Auto-open when ≥1 row is
   enrolled; collapsed otherwise.
3. `OptionsMenu` and `Warning` behavior unchanged. `state.mc` shape
   unchanged — this is pure layout.
4. Update `paramform.test.tsx`: enrollment via the row chip; the MC-tab
   panel assertions die; add one test that correlations stay editable.

**Done when:** no `tab-panel-mc` exists; enrolling from a group tab works;
enrolled count in the details summary updates; tests + e2e green; the
"nominal value comes from its group tab" hint text is obsolete — remove it.

### 2e. One run flow (RunsBar simplification) — **Done 2026-12: single ▶ Run + ± Randomness switch (`mcOn` in App), Advanced drawer keeps runs/seed, RunsBar unit tests added**

**Steps:**

1. `RunsBar.tsx` → one primary **▶ Run** button (deterministic) and,
   beside it, a toggle **± Randomness (MC)** (DE: "± Unsicherheit (MC)").
   Toggle off (default): Run does exactly today's deterministic run.
   Toggle on: Run executes deterministic + MC in one pass (progress %
   inline on the button); disabled with a tooltip when 0 parameters are
   enrolled.
2. `mcRuns`/`seed` move into a small "Advanced" popover on the run bar
   (Mantine `Popover`, same pattern as OptionsMenu); the enrolled-count
   hint lives in the 2d details card, not here.
3. `App.tsx`: `runMc` fallback path already runs nominal+MC — reuse it for
   the combined run; the worker path posts the same `{type:'run'}` message
   (worker already recomputes nominal). No engine changes.
4. Tests: RunsBar unit tests for toggle-on/run behavior; smoke test keeps
   using the deterministic path (default state) — button text "Run" stays.

**Done when:** a fresh user sees exactly two controls (Run, ± Randomness);
deterministic-only behavior is byte-identical to today (results test
unchanged); MC-with-toggle flow covered by a unit test; e2e green.

### 2f. Guidance & emptiness states (small, last) — **Done 2026-12: `buyvsrent.touched` needed-dots on essentials rows, `buyvsrent.ran` retires the first-run hint, both cleared/set in App**

**Steps:**

1. Essentials card (2b): each row renders a subtle "needed" dot until the
   user has edited it once (track touched keys in a `Set<string>` in
   localStorage `buyvsrent.touched`, cleared on Reset) — communicates
   "what needs to be done" without validation nagging.
2. First-run hint under the card: "Fill the 9 values, then press ▶ Run.
   Everything else has sensible defaults." (DE/EN). Hide it once any run
   has happened (persist a flag).
3. No new warnings; `Warnings.tsx` untouched.

**Done when:** dots disappear as values are touched; hint gone after the
first run; state survives reload; tests for the touched-persistence.

---

## Explicit non-goals (unchanged from v2)

- No backend, accounts, or telemetry/analytics — everything stays in the
  browser.
- No "you should buy" recommendation: the app presents scenarios and leaves
  the decision to the user (the not-financial-advice disclaimer exists).
- No foreign-market tax models: German-law specific by design
  (Abgeltungsteuer, § 23 EStG, Grunderwerbsteuer) — generalize only if the
  tax model becomes parameterized, never by special-casing.

## Archive (done — context only, do not re-open)

- **Roadmap v2 (2025-08 → 2026-11, fully completed):** mobile-first UI
  redesign (Priority 1); engine realism 2a–2f (repayment shapes, Disagio,
  Vorabpauschale, Bereitstellungszinsen, energy classes, couple mode);
  quality 3a–3c (Playwright e2e in CI, share-link compression, chart a11y);
  product 4a–4d (print one-pager, sliders, scenario comparison, PWA);
  long-term 5a (App.tsx split) and 5b (Plotly decision: **kept** — lazy
  1.41 MB gzip chunk, SW-cached; revisit only if a lightweight lib covers
  all six chart types). Item details with numbers live in the git history
  of this file (see v2, commits up to `c998d28`).
- v1 items (formatting helpers, paramform tests, vendor split, DE/EN
  toggle, sondertilgung cap, accessible HelpTip, ErrorBoundary, engine
  invariants tests, CI test job, city presets, Mantine merge).
