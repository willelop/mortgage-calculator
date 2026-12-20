/**
 * UI smoke test — mounts the real App in jsdom and asserts the results render.
 * Catches blank-page regressions (hook-order violations, render crashes…).
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../../App';
import { defaultState } from '../../engine/params';
import { autosaveState, loadAutosave, clearAutosave, localStorageSave, localStorageDelete } from '../../engine/state-io';
import { ErrorBoundary } from '../ErrorBoundary';

// vitest globals are off → testing-library's auto-cleanup doesn't register;
// unmount every render after each test so queries don't match stale DOM.
afterEach(cleanup);
afterAll(() => { vi.restoreAllMocks(); });

// Plotly's module init needs APIs jsdom lacks; stub the URL blob layer.
// Mantine needs window.matchMedia (color scheme) and ResizeObserver (indicators).
beforeAll(() => {
  if (!window.URL.createObjectURL) {
    (window.URL as unknown as Record<string, unknown>).createObjectURL = vi.fn(() => 'blob:mock');
    (window.URL as unknown as Record<string, unknown>).revokeObjectURL = vi.fn();
  }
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
  if (!window.ResizeObserver) {
    class ResizeObserverStub {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    window.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
  }
});

// All form panels stay mounted (inactive tabs are only hidden), so queries
// reach every input without switching tabs.

describe('App smoke', () => {
  it('renders parameters and nominal results without crashing', () => {
    clearAutosave();
    const { container } = render(<App />);
    // header + form are present
    expect(screen.getByText(/Buy vs\. Rent/)).toBeTruthy();
    expect(container.querySelector('.param-box')).toBeTruthy();
    // the useEffect filled in the nominal scenario → key numbers visible
    expect(screen.getAllByText(/Buy − rent/i).length).toBeGreaterThan(0);
    // amortization card exists (loan > 0 in defaults)
    // print one-pager repeats this label — the print section is display:none on
    // screen but jsdom doesn't load CSS, so match all occurrences
    expect(screen.getAllByText(/Restschuld after fixed period/).length).toBeGreaterThan(0);
    // no error boundary / blank output
    expect(container.textContent!.length).toBeGreaterThan(500);
  });
});

describe('autosave — values survive a reload', () => {
  it('round-trips state through the autosave slot', () => {
    clearAutosave();
    expect(loadAutosave()).toBeNull();
    const s = defaultState();
    s.values['property_price'] = 432_100;
    autosaveState(s);
    const restored = loadAutosave();
    expect(restored?.values['property_price']).toBe(432_100);
    expect(restored?.values['fixed_rate']).toBe(s.values['fixed_rate']);
  });

  it('restores the last session on mount (price visible in the form + toast)', () => {
    clearAutosave();
    const s = defaultState();
    s.values['property_price'] = 432_100;
    autosaveState(s);
    render(<App />);
    expect(screen.getByText('Restored your last session.')).toBeTruthy();
    // slider params render a second (hidden) input with the same value
    expect(screen.getAllByDisplayValue('432100').length).toBeGreaterThan(0);
  });
});

describe('repayment mode UI', () => {
  it('help tooltips ("?" marks) are present on parameter fields', () => {
    clearAutosave();
    const { container } = render(<App />);
    expect(container.querySelectorAll('.help-tip').length).toBeGreaterThan(20);
    expect(container.querySelector('.help-tooltip')).toBeTruthy();
  });

  it('switching to "Monthly payment" swaps Anfangstilgung for the payment input', () => {
    clearAutosave();
    const { container } = render(<App />);
    // default mode: Anfangstilgung visible…
    expect(screen.getAllByText(/Initial amortization \(Anfangstilgung\)/).length).toBeGreaterThan(0);
    // …find the repayment-mode select among all param selects (energy class etc. exist too)
    const allSelects = Array.from(container.querySelectorAll('.param-input select')) as HTMLSelectElement[];
    const isModeSelect = (sel: HTMLSelectElement) =>
      Array.from(sel.options).some((o) => /Monthly payment/.test(o.textContent ?? ''));
    const modeSelect = allSelects.find(isModeSelect);
    expect(modeSelect).toBeTruthy();
    expect(modeSelect!.value).toBe('0');
    fireEvent.change(modeSelect!, { target: { value: '1' } });
    expect(screen.getAllByText(/Desired monthly payment/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Initial amortization \(Anfangstilgung\)/)).toBeNull();
    expect((allSelects.find(isModeSelect) as HTMLSelectElement).value).toBe('1');
  });
});

describe('scenario comparison (roadmap 4c)', () => {
  it('picking a saved scenario renders a second results column', () => {
    clearAutosave();
    const s = defaultState();
    s.values.rent_cold = 3000;
    localStorageSave('High rent', s);
    try {
      render(<App />);
      const sel = screen.getByTestId('compare-select');
      fireEvent.change(sel, { target: { value: 'High rent' } });
      // dedicated comparison column with a header and its own key numbers
      expect(screen.getByText(/Compared with: High rent/)).toBeTruthy();
      expect(screen.getAllByText(/End comparison/).length).toBeGreaterThan(0);
      // two Results instances → the difference stat appears twice
      expect(screen.getAllByText(/Difference \(buy − rent/).length).toBeGreaterThanOrEqual(2);
    } finally {
      localStorageDelete('High rent');
    }
  });
});

describe('live recompute (roadmap v9 C4)', () => {
  it('results update ~300 ms after an edit without pressing Run', async () => {
    clearAutosave();
    render(<App />);
    const before = document.querySelector('.col-results')?.textContent;
    const rent = screen.getAllByDisplayValue('1650')
      .filter((el) => (el as HTMLInputElement).type === 'number')[0];
    fireEvent.change(rent, { target: { value: '2000' } });
    // debounce 300 ms + sensitivity sweep — wait generously
    await new Promise((r) => setTimeout(r, 1500));
    const after = document.querySelector('.col-results')?.textContent;
    expect(after).not.toBe(before);
  });
});

describe('dark theme toggle', () => {
  it('toggles data-theme on <html> and persists the choice', () => {
    clearAutosave();
    localStorage.removeItem('buyvsrent.theme');
    const { unmount } = render(<App />);
    const toggle = screen.getByTitle(/Switch to dark theme/);
    expect(document.documentElement.dataset.theme === 'dark' || document.documentElement.dataset.theme === 'light').toBe(true);

    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('buyvsrent.theme')).toBe('dark');
    expect(screen.getByTitle('Switch to light theme')).toBeTruthy();

    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('buyvsrent.theme')).toBe('light');
    unmount();
    localStorage.removeItem('buyvsrent.theme');
  });
});

describe('saved scenarios modal & reactive dropdowns', () => {
  it('saves via modal, updates compare dropdown, and clears with confirmation', () => {
    clearAutosave();
    localStorage.removeItem('buyvsrent.scenarios');
    render(<App />);

    // Open Save modal via the Scenarios section and save a scenario
    fireEvent.click(screen.getByTestId('scenarios-save'));
    const nameInput = screen.getByLabelText(/Scenario name/i) as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: 'Suburb test' } });
    fireEvent.submit(nameInput.closest('form')!);

    // Toast + Compare select reactively show the saved scenario
    expect(screen.getByText(/Saved scenario "Suburb test"/)).toBeTruthy();
    const compareSel = screen.getByTestId('compare-select') as HTMLSelectElement;
    expect(Array.from(compareSel.options).some((o) => o.value === 'Suburb test')).toBe(true);

    // Start comparison, then clear saved scenarios via the ⋯ menu + confirmation
    fireEvent.change(compareSel, { target: { value: 'Suburb test' } });
    expect(screen.getByText(/Compared with: Suburb test/)).toBeTruthy();

    fireEvent.click(screen.getByTestId('app-menu'));
    fireEvent.click(screen.getByRole('menuitem', { name: /Clear saved/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Delete$/i }));

    expect(screen.queryByText(/Compared with: Suburb test/)).toBeNull();
    expect(Array.from(compareSel.options).some((o) => o.value === 'Suburb test')).toBe(false);
    localStorage.removeItem('buyvsrent.scenarios');
  });
});

describe('ErrorBoundary', () => {
  it('renders the recovery card instead of crashing the tree', () => {
    function Boom(): JSX.Element {
      throw new Error('boom');
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Reload')).toBeTruthy();
    expect(screen.getByText('Reset parameters & reload')).toBeTruthy();
    spy.mockRestore();
  });
});
