# UI flow correction plan v2 — sidebar nav + profile-reactive wizard

Status: proposal for review, 2026-12-19 (supersedes the tab debate in
`ui-navigation-proposal.md`). Interactive sketch served at
`http://localhost:4173/wireframe.html` during the session. **Not implemented
until the user approves.**

## The one mental model

**Pick a mode → enter data → read live results → optionally run Monte Carlo.**

- One persistent navigation (left sidebar on desktop, bottom nav on mobile)
  with 5 fixed destinations: ✏️ Inputs · 📊 Results · 🎲 Monte Carlo ·
  ⚖ Compare · 🗂 Scenarios. No tabs-inside-tabs; every destination is a
  full page.
- The **mode selector** (Simple / Standard / Expert — the existing
  `FEATURE_PROFILES` from roadmap v6 1a) lives in ONE visible place (Inputs
  page head), not buried in the Options menu.
- The **wizard reacts to the mode**: one component, different step sets
  (see below). Results recompute live (debounced) in every mode; Monte Carlo
  keeps its explicit ▶ Run.

## Profile-reactive wizard (step sets)

| Mode | Input UI | Steps |
|---|---|---|
| 🧭 Simple | guided stepper | 5 steps, essentials only (property, financing, renting, investing, review) |
| ⚙️ Standard | guided stepper | 6–7 steps, + default-on extras (purchase costs, nebenkosten, rent growth, capital split) |
| 🧩 Expert | existing full tabbed form | wizard button becomes "open full form"; MC & correlations tab included |

Implementation: a pure data file `src/ui/wizard-steps.ts` mapping
`ProfileKey → step[]` (keys + i18n label keys); `Wizard.tsx` reads
`currentProfile(state)` (engine, exists) and renders the matching set.

## Chunks (each = one commit, full gate, disjoint files)

| # | Chunk | Files | Model | Done when |
|---|---|---|---|---|
| C1 | Mode selector surfaced on the Inputs page head (reuse `FEATURE_PROFILES`/`applyFeatureProfile`/`currentProfile`) | `App.tsx`, `EssentialsForm.tsx` | large | selector visible above the form; switching mode changes on-state; gate green |
| C2a | Wizard step-set data file + DE/EN/ES step labels | new `src/ui/wizard-steps.ts` | **nano** | data file matches the contract table above; tsc green |
| C2b | `Wizard.tsx` reads `currentProfile(state)`, renders matching steps; Expert → button opens full form | `src/ui/Wizard.tsx`, `Toolbar.tsx` | large | wizard shows 5/6-7 steps per mode; unit tests updated |
| C3a | Sidebar (desktop) / bottom nav (mobile) layout replacing the Inputs/Results SegmentedControl; 5 destination sections | `App.tsx`, `styles.css` (layout part) | large (App) + **nano** (CSS block) | nav visible, sections switch, mobile bottom nav works |
| C3b | Nav CSS block (sidebar, bottom nav, active states — CSS variables only) | `src/styles.css` | **nano** | classes per contract; no hex colors |
| C4 | Live recompute: debounced `refresh(state)` in `handleParamChange`; runs bar becomes MC-only ▶ Run | `App.tsx`, `RunsBar.tsx` | large | results update ~300 ms after an edit; MC still explicit |
| C5 | Toolbar consolidation: presets/share/save/compare/print/reset into one ⋯ menu | `Toolbar.tsx`, `AppModals.tsx` | **nano** (strict file list) + large review | top bar = logo, 🧭, language, theme, ⋯ |
| C6 | Test migration: update unit + e2e specs to the new nav (old tab testids disappear), new nav e2e spec | `__tests__/`, `e2e/` | large (unit) + **nano** (e2e spec vs contract) | full gate incl. playwright green |

Nano chunks get a self-contained prompt with the exact contract (testids,
class names, string keys) — per `.agents/instructions/small-models.md` they
never touch engine math, `App.tsx` state flow, or param defaults.

## Order

C1 → C2a → C2b → C3a/C3b → C4 → C5 → C6. C2a and C3b (pure data/CSS) can run
as nano sub-sessions in parallel with the large-model chunks once their
contracts are pinned here.

## Non-goals

- No engine changes, no param-registry changes, no new parameters.
- Monte Carlo never auto-runs.
- `plan/` stays gitignored; pushes from the user's machine.
