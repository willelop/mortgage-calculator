# UI navigation proposal — "live single-flow" (NOT yet implemented)

Status: proposal for review, 2026-12-19. Interactive sketch was served at
`http://localhost:4173/wireframe.html` during the session (copy lived in the
gitignored `dist/`). Do not implement before the user approves.

## Diagnosis of the current UI

1. **Inputs/Results is a hard tab switch even on desktop** — results are hidden
   behind a tab, and they are *stale*: `handleParamChange` updates state but
   does not re-run, so numbers only refresh after pressing ▶ Run in the runs
   bar. Users edit, see nothing, and wonder if the app reacted.
2. **The top bar carries 11 controls** (wizard, language, theme, preset,
   share, save, clear, reset, options, print, compare) — crowded on desktop,
   icon-only and cramped on phones.
3. The ▶ Run button sits in its own bar, detached from both inputs and results.

## Proposal A (recommended): live single-flow

- **Slim app bar**: logo/title, 🧭 Wizard (primary), language, theme, and a
  single ⋯ Menu containing presets, saved scenarios, compare, share, save,
  options (feature toggles), print/PDF, reset.
- **One scrollable column** with a sticky section nav — ✏️ Inputs · 📊 Results ·
  🎲 Monte Carlo · 🌪 Sensitivity — with scrollspy highlighting; on mobile the
  nav becomes a swipeable chip row and ▶ Run docks as a bottom bar.
- **Live results**: the nominal scenario + sensitivity recompute automatically
  (debounced ~300 ms) on every input change — the engine's nominal run is
  milliseconds, so this is free. ▶ Run becomes the explicit **Monte Carlo**
  action (with progress/cancel), which is the only expensive run.
- **Inputs section** = the wizard's 5 steps rendered inline (accordion), with
  the essentials card as the collapsed default and "show all" for the full form.

## Proposal B (less invasive alternative)

Keep the two-pane idea but make it master-detail: on desktop, inputs in a
sticky left column, results scroll on the right (no tabs); tabs only below
~900 px. Same slim app bar as A. Still needs live recompute to feel modern.

## Recommendation

**A**, because the tab switch is the core confusion and live recompute removes
the "did it update?" moment entirely; B is the fallback if a one-column layout
feels too long on desktop.

## Implementation sketch (if approved)

1. `App.tsx`: drop `mainTab` SegmentedControl; render sections in one `<main>`;
   add scrollspy sub-nav; debounce `refresh(state)` inside `handleParamChange`.
2. `Toolbar.tsx`: move preset/share/save/clear/reset/options/print/compare
   into a single dropdown (extend `OptionsMenu` or a new `AppMenu`).
3. RunsBar → bottom-docked "▶ Run Monte Carlo" bar (mobile) / inline in the
   MC section (desktop).
4. Reuse `Wizard.tsx` step components as inline input sections.
5. Tests: update app-smoke/wizard e2e (tab testids disappear), add scrollspy
   + live-recompute tests. Full gate.

## Model split for implementation

Large model: App.tsx restructure + live-recompute wiring + tests. Nano
sub-session: Toolbar menu consolidation + CSS for sub-nav/bottom bar (disjoint
files), per `.agents/instructions/small-models.md`.
