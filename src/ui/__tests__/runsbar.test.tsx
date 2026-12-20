/**
 * Unit tests for the MC-only RunsBar (roadmap v9 live single-flow).
 * ▶ Run is now the explicit Monte-Carlo action — the nominal scenario
 *  recomputes live on every edit, so there is no ± Randomness toggle.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { RunsBar } from '../RunsBar';

afterEach(cleanup);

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

function Harness(overrides: Partial<Parameters<typeof RunsBar>[0]> = {}) {
  const props: Parameters<typeof RunsBar>[0] = {
    lang: 'en',
    running: null,
    mcRuns: 1000,
    seed: 42,
    mcProgress: null,
    enrolledCount: 2,
    onRun: () => {},
    onCancelMc: () => {},
    onMcRunsChange: () => {},
    onSeedChange: () => {},
    ...overrides,
  };
  let onRunCallsSeen = 0;
  const record = {
    getOnRunCalls: () => onRunCallsSeen,
    onRun: () => { onRunCallsSeen++; },
  };
  render(
    <MantineProvider>
      <RunsBar {...props} onRun={record.onRun} />
    </MantineProvider>,
  );
  return record;
}

describe('RunsBar MC-only flow (roadmap v9)', () => {
  it('shows the ▶ Run Monte Carlo button and the Advanced toggle', () => {
    Harness();
    expect(screen.getByRole('button', { name: /Run Monte Carlo/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Advanced/ })).toBeTruthy();
  });

  it('clicking Run calls onRun once', () => {
    const h = Harness();
    fireEvent.click(screen.getByRole('button', { name: /Run Monte Carlo/ }));
    expect(h.getOnRunCalls()).toBe(1);
  });

  it('disables Run when no parameters are enrolled for MC', () => {
    Harness({ enrolledCount: 0 });
    const btn = screen.getByRole('button', { name: /Run Monte Carlo/ }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });

  it('shows inline progress while the MC is running and offers cancel', () => {
    Harness({ running: 'mc', mcProgress: 0.42 });
    expect(screen.getByText(/Simulating… 42 %/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Cancel/ })).toBeTruthy();
  });

  it('the Advanced drawer reveals runs & seed on tap', () => {
    Harness();
    fireEvent.click(screen.getByRole('button', { name: /Advanced/ }));
    expect(screen.getByLabelText('Number of Monte Carlo runs (mobile)')).toBeTruthy();
    expect(screen.getByLabelText('Random seed (mobile)')).toBeTruthy();
  });
});
