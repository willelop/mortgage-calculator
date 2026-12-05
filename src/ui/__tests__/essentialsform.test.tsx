// @vitest-environment jsdom
/**
 * Unit tests for the "Your situation" essentials card (roadmap 2b).
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { EssentialsForm } from '../EssentialsForm';
import { defaultState, PARAM_MAP, ParamState } from '../../engine/params';

afterEach(cleanup);

// jsdom lacks window.matchMedia (needed by Mantine)
beforeAll(() => {
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (q: string) => ({
        matches: false, media: q, onchange: null,
        addListener() {}, removeListener() {},
        addEventListener() {}, removeEventListener() {},
        dispatchEvent: () => false,
      }),
    });
  }
});

function Harness({ initial, onState }: { initial: ParamState; onState?: (s: ParamState) => void }) {
  const [state, setState] = useState(initial);
  return (
    <MantineProvider>
      <EssentialsForm
        state={state}
        onChange={(s) => { setState(s); onState?.(s); }}
        onShowAll={() => {}}
      />
    </MantineProvider>
  );
}

/** The number input and its linked slider share the aria-label; picks the
 *  editable control (number input, or the select for kind='select'). */
function controlByLabel(label: string | RegExp): HTMLInputElement | HTMLSelectElement {
  const cands = screen.getAllByLabelText(label).filter(
    (el): el is HTMLInputElement | HTMLSelectElement =>
      (el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'number') ||
      el.tagName === 'SELECT',
  );
  expect(cands.length).toBeGreaterThan(0);
  return cands[0];
}

describe('EssentialsForm (roadmap 2b)', () => {
  it('renders the 9 essential params in repayment mode 0 (initial_tilgung swapped in, monthly_payment hidden)', () => {
    render(<Harness initial={defaultState()} />);
    const essentialKeys = Object.values(PARAM_MAP)
      .filter((d) => d.tier === 'essential')
      .map((d) => d.label);
    for (const label of essentialKeys) {
      if (label === PARAM_MAP.monthly_payment.label) continue; // hidden in mode 0
      expect(controlByLabel(label)).toBeTruthy();
    }
    // initial_tilgung is visible in mode 0 even though it is not essential
    expect(controlByLabel(PARAM_MAP.initial_tilgung.label)).toBeTruthy();
  });

  it('swaps initial_tilgung for monthly_payment in payment mode (visibleWhen reuse)', () => {
    const s = defaultState();
    s.values.tilgung_mode = 1;
    render(<Harness initial={s} />);
    expect(controlByLabel(PARAM_MAP.monthly_payment.label)).toBeTruthy();
    expect(screen.queryAllByLabelText(PARAM_MAP.initial_tilgung.label)).toHaveLength(0);
  });

  it('editing a value calls onChange with the updated state', () => {
    let seen: ParamState | null = null;
    render(<Harness initial={defaultState()} onState={(s) => { seen = s; }} />);
    const input = controlByLabel(PARAM_MAP.property_price.label);
    fireEvent.change(input, { target: { value: '620000' } });
    expect(seen).not.toBeNull();
    expect(seen!.values.property_price).toBe(620000);
  });

  it('offers the "show all inputs" escape hatch', () => {
    let shown = false;
    render(
      <MantineProvider>
        <EssentialsForm state={defaultState()} onChange={() => {}} onShowAll={() => { shown = true; }} />
      </MantineProvider>,
    );
    fireEvent.click(screen.getByTestId('show-all-inputs'));
    expect(shown).toBe(true);
  });

  it('shows needed-dots only on untouched keys (roadmap 2f)', () => {
    const { container } = render(
      <MantineProvider>
        <EssentialsForm
          state={defaultState()}
          onChange={() => {}}
          onShowAll={() => {}}
          touched={new Set(['property_price'])}
        />
      </MantineProvider>,
    );
    const boxes = Array.from(container.querySelectorAll('.param-box'));
    expect(boxes.length).toBeGreaterThanOrEqual(9);
    const dots = container.querySelectorAll('.needed-dot');
    // exactly the rows except property_price carry a dot
    expect(dots.length).toBe(boxes.length - 1);
    const priceBox = boxes.find((b) => b.textContent?.includes('Property price'))!;
    expect(priceBox.querySelector('.needed-dot')).toBeNull();
  });

  it('shows the first-run hint only while asked to (roadmap 2f)', () => {
    render(
      <MantineProvider>
        <EssentialsForm state={defaultState()} onChange={() => {}} onShowAll={() => {}} showFirstRunHint />
      </MantineProvider>,
    );
    expect(screen.getByTestId('first-run-hint').textContent).toContain('▶ Run');
  });

  it('hides the first-run hint after a run has happened', () => {
    render(
      <MantineProvider>
        <EssentialsForm state={defaultState()} onChange={() => {}} onShowAll={() => {}} showFirstRunHint={false} />
      </MantineProvider>,
    );
    expect(screen.queryByTestId('first-run-hint')).toBeNull();
  });
});
