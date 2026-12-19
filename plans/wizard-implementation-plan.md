# Guided wizard ("Assistent") — implementation plan

Written 2026-12-19, roadmap v8. Goal: a first-time user reaches a first
result in ~5 guided steps without seeing the full tabbed form.

## Concept

A modal wizard (`src/ui/Wizard.tsx`) that walks through the essential
parameters in five steps, reusing the existing `ValueBox` rows so every input
looks and behaves exactly like the full form. On the last step the user presses
▶ Run: the nominal scenario runs and the app switches to the results tab.

Steps (param keys, in registry order; `visibleWhen` respected via `defVisible`):

1. **Property** — `property_price`, `horizon_years`
2. **Financing** — `equity`, `fixed_rate`, `fixed_years`, `tilgung_mode`,
   plus `initial_tilgung` or `monthly_payment` depending on `tilgung_mode`
3. **Renting** — `rent_cold`, `rent_increase`
4. **Investing** — `expected_return_stocks`, `capital_stocks`, `capital_bonds`
5. **Review & run** — read-only summary of the key values + ▶ Run button

## Integration points (minimal, no engine changes)

- `src/ui/Wizard.tsx` — new component. Props: `opened`, `onClose`, `state`,
  `onChange` (App's `handleParamChange`, so touched-dots + autosave keep
  working), `onFinish`. Local `STR: Record<Lang, …>` for all wizard strings
  (precedent: `EssentialsForm`), exported so `Toolbar` can reuse the button
  label.
- `src/App.tsx` — `wizardOpen` state; auto-open once for a fresh session
  (no share link, no autosave) unless `localStorage 'buyvsrent.wizardSeen'`
  is set; set the key on close/finish. `onFinish` = close + `run()` +
  `setMainTab('results')` + `markRan()`.
- `src/ui/Toolbar.tsx` — 🧭 button `data-testid="open-wizard"` opening the
  modal (label from the wizard STR).
- `src/styles.css` — `.wizard-*` classes only, using existing CSS variables
  (theme-safe per the add-theme-aware-ui skill; no new colors, no hex).
- No engine changes; no param-registry changes.

## Contract (testids / classes — the e2e and unit tests pin these)

- `data-testid="open-wizard"` — toolbar button
- `data-testid="wizard-modal"` — the modal root
- `data-testid="wizard-step-<1..5>"` — each step's content wrapper
- `data-testid="wizard-back"`, `data-testid="wizard-next"`, `data-testid="wizard-finish"`
- CSS classes: `.wizard-steps`, `.wizard-body`, `.wizard-actions`, `.wizard-summary`

## Tests

- Unit (jsdom, `src/ui/__tests__/wizard.test.tsx`): mount App → click
  `open-wizard` → step through with `wizard-next` → change a value on step 1
  → `wizard-finish` → assert results tab visible and state changed.
- E2E (Playwright, `e2e/wizard.spec.ts`): same flow against the dev server,
  plus mobile viewport smoke.

## Model-usage plan (cost optimization)

| Work | Model | Why |
|---|---|---|
| Plan, roadmap entry, `Wizard.tsx`, App/Toolbar wiring, unit test, gate, commits | large (this session) | state-flow design touches App.tsx; must own the contract (testids) the other tasks pin |
| `e2e/wizard.spec.ts` + `.wizard-*` CSS block | nano sub-session (own worktree) | pure test/CSS authoring against the written contract; disjoint files (`e2e/`, `styles.css`) |

Both run the full gate before committing; the nano branch merges after the
core lands (files are disjoint, so the merge is clean).

## Done when

Fresh visit → wizard auto-opens → 5 steps → ▶ Run → results tab shows the
nominal scenario; full gate green (tsc, vitest, build, playwright); strings
in DE/EN/ES; works in dark theme.
