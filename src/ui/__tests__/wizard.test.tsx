/**
 * Wizard flow tests (roadmap v8): open via toolbar, step through the 5 steps,
 * edit a value, finish → results tab. Plus the once-only auto-open for fresh
 * sessions. English is the test language.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../../App';
import { clearAutosave } from '../../engine/state-io';
import { ErrorBoundary } from '../ErrorBoundary';

afterEach(cleanup);
afterAll(() => { vi.restoreAllMocks(); });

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
        addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {},
        dispatchEvent: () => false,
      }),
    });
  }
  if (!window.ResizeObserver) {
    class ResizeObserverStub { observe() {} unobserve() {} disconnect() {} }
    window.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
  }
});

function freshStorage(): void {
  window.localStorage.clear();
  clearAutosave();
}

describe('wizard (roadmap v8)', () => {
  it('auto-opens once for a fresh session and not again after being seen', () => {
    freshStorage();
    render(<ErrorBoundary><App /></ErrorBoundary>);
    // fresh visit → wizard auto-opens on step 1
    expect(screen.getByTestId('wizard-step-1')).toBeTruthy();
    // closing persists the seen flag
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(window.localStorage.getItem('buyvsrent.wizardSeen')).toBe('1');
  });

  it('walks the 5 steps, accepts an edit, and finishes onto the results tab', () => {
    freshStorage();
    window.localStorage.setItem('buyvsrent.wizardSeen', '1'); // no auto-open
    const { container } = render(<ErrorBoundary><App /></ErrorBoundary>);

    fireEvent.click(screen.getByTestId('open-wizard'));
    expect(screen.getByTestId('wizard-step-1')).toBeTruthy();

    // edit the property price on step 1 (number input, not the slider's hidden input)
    const priceInputs = screen.getAllByDisplayValue('500000')
      .filter((el) => (el as HTMLInputElement).type === 'number');
    expect(priceInputs.length).toBeGreaterThan(0);
    fireEvent.change(priceInputs[0], { target: { value: '600000' } });

    // step through to the review step (step count depends on the active
    // profile — default state is 'standard', roadmap v9 C2b)
    for (let s = 0; s < 10 && screen.queryByTestId('wizard-finish') === null; s++) {
      fireEvent.click(screen.getByTestId('wizard-next'));
    }
    expect(screen.getByTestId('wizard-finish')).toBeTruthy();
    // back works
    fireEvent.click(screen.getByTestId('wizard-back'));
    expect(screen.queryByTestId('wizard-finish')).toBeNull();
    fireEvent.click(screen.getByTestId('wizard-next'));

    // review shows the edited price (de-DE money format: 600.000 €)
    expect(screen.getByTestId('wizard-summary').textContent).toContain('600.000');

    // finish → modal closes, results tab becomes the visible column
    fireEvent.click(screen.getByTestId('wizard-finish'));
    expect(screen.queryByTestId('wizard-step-5')).toBeNull();
    const resultsCol = container.querySelector('.col-results');
    expect(resultsCol?.hasAttribute('hidden')).toBe(false);
    expect(window.localStorage.getItem('buyvsrent.wizardSeen')).toBe('1');
  });

  it('reacts to the mode: Simple shows 5 steps, Expert shows the full-form hint', () => {
    freshStorage();
    window.localStorage.setItem('buyvsrent.wizardSeen', '1');
    render(<ErrorBoundary><App /></ErrorBoundary>);

    // switch to Simple via the mode card (roadmap v9 C1/C2b)
    fireEvent.click(screen.getByRole('radio', { name: /Simple/ }));
    fireEvent.click(screen.getByTestId('open-wizard'));
    // simple = 5 steps: walk 4 times → review (finish visible)
    for (let s = 0; s < 4; s++) fireEvent.click(screen.getByTestId('wizard-next'));
    expect(screen.getByTestId('wizard-finish')).toBeTruthy();
    expect(screen.getByTestId('wizard-step-5')).toBeTruthy();

    // switch to Expert (full detail) → wizard shows the full-form hint
    fireEvent.keyDown(document.body, { key: 'Escape' });
    fireEvent.click(screen.getByRole('radio', { name: /Full detail/ }));
    fireEvent.click(screen.getByTestId('open-wizard'));
    expect(screen.getByTestId('wizard-expert')).toBeTruthy();
    expect(screen.getByTestId('wizard-full-form')).toBeTruthy();
  });
});
