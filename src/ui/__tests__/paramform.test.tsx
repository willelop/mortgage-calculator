/**
 * Unit tests for the tabbed ParamForm and the Options dropdown menu.
 * Complements app-smoke (which mounts the whole App) by testing the
 * settings interactions directly.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import React, { useState } from 'react';
import { cleanup, fireEvent, getByTestId, render, screen, within } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { ParamForm } from '../ParamForm';
import { OptionsMenu } from '../OptionsMenu';
import { defaultState, PARAM_DEFS, defVisible, ParamState } from '../../engine/params';

afterEach(cleanup);

// jsdom lacks window.matchMedia (needed by Mantine's color-scheme manager)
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
  // Mantine's FloatingIndicator (SegmentedControl in the Options menu) needs it
  if (!window.ResizeObserver) {
    class ResizeObserverStub {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    window.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
  }
});

/** Wraps ParamForm + OptionsMenu over one shared ParamState, like App does. */
function Harness({ initial, onState }: { initial: ParamState; onState?: (s: ParamState) => void }) {
  const [state, setState] = useState(initial);
  return (
    <MantineProvider>
      <ParamForm state={state} onChange={(s) => { setState(s); onState?.(s); }} />
      <OptionsMenu state={state} onChange={(s) => { setState(s); onState?.(s); }} />
    </MantineProvider>
  );
}

describe('tabbed ParamForm', () => {
  it('has one tab per FORM_GROUPS entry, first tab active by default', () => {
    const { container } = render(<MantineProvider><ParamForm state={defaultState()} onChange={() => {}} /></MantineProvider>);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.length).toBe(4);
    expect((tabs[0].textContent ?? '').includes('Property & costs')).toBe(true);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect((tabs[tabs.length - 1].textContent ?? '').includes('Investing')).toBe(true);
    // all panels stay mounted; inactive ones are hidden
    expect(container.querySelectorAll('[role="tabpanel"]').length).toBe(4);
  });

  it('the union of tab params covers all non-correlation, non-switch params', () => {
    render(<MantineProvider><ParamForm state={defaultState()} onChange={() => {}} /></MantineProvider>);
    // visit every consolidated tab, then all their text must cover the registry
    const tabName: Record<string, RegExp> = {
      property: /Property & costs/,
      financing: /Financing/,
      renting: /Renting/,
      investing: /Investing/,
    };
    for (const s of Object.keys(tabName)) {
      fireEvent.click(screen.getByRole('tab', { name: tabName[s] }));
    }
    const panels = document.body.querySelectorAll('[role="tabpanel"]');
    const text = Array.from(panels).map((p) => p.textContent ?? '').join(' ');
    for (const d of PARAM_DEFS) {
      if (d.group === 'correlations' || d.kind === 'switch') continue;
      if (!defVisible(d, defaultState().values)) continue;
      expect(text.includes(d.label)).toBe(true); // reachable from some tab
    }
  });

  it('edits survive switching tabs (panels stay mounted, hidden ones inactive)', () => {
    render(<MantineProvider><ParamForm state={defaultState()} onChange={() => {}} /></MantineProvider>);
    // Property & costs tab is active: change the time horizon 25 → 30
    fireEvent.change(screen.getByDisplayValue('25'), { target: { value: '30' } });
    // switch away and back
    fireEvent.click(screen.getByRole('tab', { name: /Financing/ }));
    expect((visibleTabPanel(document.body).textContent ?? '').includes('Fixed interest rate')).toBe(true);
    fireEvent.click(screen.getByRole('tab', { name: /Property & costs/ }));
    expect(screen.getByDisplayValue('30')).toBeTruthy();
  });

  it('MC enrollment is inline via the row chip and auto-opens the correlations card', () => {
    const { container } = render(<Harness initial={defaultState()} />);
    const details = () => getByTestId(container, 'mc-details') as HTMLDetailsElement;
    // no tab-panel-mc exists anymore (roadmap 2d)
    expect(container.querySelector('[data-testid="tab-panel-mc"]')).toBeNull();
    // correlations card starts collapsed
    expect(details().open).toBe(false);
    // correlations stay editable inside the card
    const corr = within(details()).getAllByText('ρ(stocks, property)')[0].closest('.param-box') as HTMLElement;
    expect(corr.querySelector('input[type="number"]')).toBeTruthy();
    // enroll the stocks return (mcable) from its own tab row
    fireEvent.click(screen.getByRole('tab', { name: /Investing/ }));
    fireEvent.click(screen.getByLabelText(/Enroll Expected return — stocks in Monte Carlo/));
    const mc = container.querySelector('.param-mc') as HTMLElement;
    expect(mc).toBeTruthy();
    expect((mc.querySelector('select') as HTMLSelectElement).value).toBe('lognormal');
    // min/max seeded from the nominal spec
    const nums = Array.from(mc.querySelectorAll('input[type="number"]')).map((i) => (i as HTMLInputElement).value);
    expect(nums.length).toBe(2);
    expect(nums.map(Number)).toEqual([5.95, 8.05]);
    // the correlations card auto-opened and the summary count updated
    expect(details().open).toBe(true);
    expect(details().textContent).toContain('1 of');
  });
});

describe('OptionsMenu (feature toggles)', () => {
  it('toggling an optional feature flips it on and undims its value box', () => {
    const last = { current: null as ParamState | null };
    const { container } = render(<Harness initial={defaultState()} onState={(s) => (last.current = s)} />);

    // every panel is in the DOM: hausgeld box exists but dimmed (off by default)
    const box = findParamBox(container, 'Hausgeld');
    expect(box.className).toContain('off');

    fireEvent.click(screen.getByRole('button', { name: /Options/ }));
    const panel = document.querySelector('.opt-panel') as HTMLElement;
    fireEvent.click(within(panel).getByLabelText('Enable Hausgeld / WEG (condo fees)'));

    expect(last.current!.on['hausgeld_annual']).toBe(true);
    expect(box.className).not.toContain('off');
    expect(last.current!.values['hausgeld_annual']).toBe(0); // value untouched by the toggle
  });

  it('switch-kind features flip their value 0/1', () => {
    const last = { current: null as ParamState | null };
    render(<Harness initial={defaultState()} onState={(s) => (last.current = s)} />);

    fireEvent.click(screen.getByRole('button', { name: /Options/ }));
    const panel = document.querySelector('.opt-panel') as HTMLElement;
    fireEvent.click(within(panel).getByLabelText('Property growth tracks inflation'));

    expect(last.current!.values['appreciation_linked_to_inflation']).toBe(1);
  });

  it('rent growth mode is a two-choice select; the rate input hides in linked mode and its value is kept', () => {
    const last = { current: null as ParamState | null };
    const { container } = render(<Harness initial={defaultState()} onState={(s) => (last.current = s)} />);

    const rateBox = findParamBox(container, 'Rent growth');
    expect(rateBox).toBeTruthy(); // visible in fixed-rate mode (default)

    const select = screen.getByLabelText('Rent growth mode') as HTMLSelectElement;
    expect(select.value).toBe('0');

    fireEvent.change(select, { target: { value: '1' } });
    expect(last.current!.values['rent_increase_linked_to_inflation']).toBe(1);
    expect(last.current!.values['rent_increase']).toBe(2); // value preserved, not reset
    expect((screen.queryByLabelText('Rent growth mode') as HTMLSelectElement | null)).toBeTruthy();
    // the rate input is now hidden (panels stay mounted, the box disappears)
    const goneBox = Array.from(container.querySelectorAll('.param-box')).find((b) =>
      b.textContent!.includes('Nominal annual rent increase'),
    );
    expect(goneBox).toBeUndefined();
  });

  it('disabled features are dimmed, never removed', () => {
    const { container } = render(<Harness initial={defaultState()} />);
    expect(findParamBox(container, 'Hausgeld').className).toContain('off');
    expect(findParamBox(container, 'Maintenance reserve').className).not.toContain('off');
  });

  it('headline inputs have a slider linked to the value input (roadmap 4b)', () => {
    const { container } = render(<Harness initial={defaultState()} />);
    // sliders exist for the four headline params
    const sliders = container.querySelectorAll('.param-input .param-slider');
    expect(sliders.length).toBe(4);
    // keyboard interaction on the property-price slider thumb changes the value
    const priceBox = findParamBox(container, 'Property price');
    const thumb = priceBox.querySelector('[role="slider"]') as HTMLElement;
    expect(thumb).toBeTruthy();
    expect(screen.getAllByDisplayValue('500000').length).toBeGreaterThan(0); // input (+ slider hidden input)
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    // Mantine steps by def.step = 5000 → the number input now shows the new value
    expect(screen.getAllByDisplayValue('505000').length).toBeGreaterThan(0);
  });

  it('clearing a numeric input does not inject NaN into ParamState', () => {
    const last = { current: null as ParamState | null };
    render(<Harness initial={defaultState()} onState={(s) => (last.current = s)} />);
    const horizonInput = screen.getByLabelText('Time horizon') as HTMLInputElement;
    fireEvent.focus(horizonInput);
    fireEvent.change(horizonInput, { target: { value: '' } });
    // state remains finite while draft is empty, then restores on blur
    expect(horizonInput.value).toBe('');
    expect(Number.isFinite(last.current?.values['horizon_years'] ?? 25)).toBe(true);
    fireEvent.blur(horizonInput);
    expect(horizonInput.value).toBe('25');
  });
});

// --- helpers ----------------------------------------------------------------

function visibleTabPanel(root: HTMLElement): HTMLElement {
  const panels = Array.from(root.querySelectorAll('[role="tabpanel"]'));
  const visible = panels.filter((p) => getComputedStyle(p).display !== 'none');
  expect(visible.length).toBe(1);
  return visible[0] as HTMLElement;
}

function findParamBox(root: HTMLElement, labelFragment: string): HTMLElement {
  const box = Array.from(root.querySelectorAll('.param-box')).find((b) =>
    b.textContent!.includes(labelFragment),
  );
  expect(box, `param box for "${labelFragment}" not found`).toBeTruthy();
  return box as HTMLElement;
}
