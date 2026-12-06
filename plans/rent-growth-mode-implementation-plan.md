# Rent growth mode implementation plan

## Goal

Make the rent-growth assumption explicit: either use a fixed nominal annual
rate or link rent growth to the modeled inflation path. A fixed rate must not
silently receive year-to-year randomness.

## Current behavior

- `rent_increase` stores the nominal annual rent-growth rate.
- `rent_increase_linked_to_inflation` selects whether the simulation uses that
  rate or inflation.
- In Monte Carlo runs, the unlinked path also applies a hard-coded annual rent
  shock. This makes the supposedly fixed rate vary from year to year.
- Monte Carlo can separately draw `rent_increase` once per run when it is
  enrolled; that is useful uncertainty across scenarios and should remain
  distinct from annual variation.

## Proposed implementation

1. **Clarify the control in the form.** Present the existing
   `rent_increase_linked_to_inflation` setting as a two-choice control:
   “Fixed annual rate” and “Linked to inflation.” Keep the existing parameter
   key and its 0/1 representation so saved scenarios and share links remain
   compatible. Show the `rent_increase` input only in fixed-rate mode; preserve
   its value when switching modes.
2. **Make fixed-mode behavior consistent.** In deterministic runs, continue
   applying `rent_increase` as the annual nominal rate. In Monte Carlo, draw
   that rate once per run if enrolled, then keep it constant across that run’s
   years. Remove the hard-coded per-year rent shock. Do not add a separate
   annual rent-volatility control in this change.
3. **Keep inflation-linked behavior explicit.** In linked mode, apply the
   same annual inflation realization used by the scenario to rent growth,
   including Monte Carlo inflation shocks. The fixed-rate input is inactive
   while linked.
4. **Clarify the correlation setting.** Retain `corr_rent_inflation` for
   correlation between the *across-run draws* of the fixed rent-growth
   assumption and inflation, when those parameters are enrolled. Update its
   label/help text so it does not imply a year-to-year rent shock correlation.
   In linked mode, rent follows inflation directly, so this correlation has no
   additional effect.
5. **Update both languages and help text.** Keep English and German wording
   paired, explain that Monte Carlo may vary a fixed rate between runs (but
   not within a run), and make clear that linked mode follows inflation.

## Tests

- Fixed deterministic mode compounds rent using exactly the configured rate
  each year.
- Inflation-linked deterministic mode uses inflation, not the fixed-rate
  input.
- In Monte Carlo fixed mode, a run uses one sampled rent-growth rate for its
  full horizon; different runs may differ when the parameter is enrolled.
- In Monte Carlo linked mode, rent follows each year's inflation path.
- The correlation parameter affects enrolled across-run fixed-rate draws and
  is not mistaken for annual rent volatility.
- Existing share-link and saved-scenario payloads with the 0/1 link setting
  continue to load and preserve the selected mode.
- UI tests cover mode switching, conditional visibility, and value retention.

## Acceptance criteria

- A user can readily distinguish a fixed nominal rate from inflation-linked
  rent growth.
- Fixed mode has no hidden year-to-year rent randomness.
- Linked mode follows the scenario's inflation path in deterministic and
  Monte Carlo runs.
- Existing saved and shared scenarios retain their behavior.
- Type-check, unit tests, production build, and the existing end-to-end suite
  pass.

## Out of scope

- Adding a separate annual rent-volatility parameter.
- Changing property, investment, or mortgage assumptions.
