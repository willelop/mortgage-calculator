// @vitest-environment jsdom
/**
 * Unit tests for the one-run-flow RunsBar (roadmap 2e).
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
    mcOn: false,
    onMcToggle: () => {},
    onRun: () => {},
    onCancelMc: () => {},
    onMcRunsChange: () => {},
    onSeedChange: () => {},
    ...overrides,
  };
  let onRunCallsSeen = 0;
  let mcToggle: boolean | null = null;
  const record = {
    getOnRunCalls: () => onRunCallsSeen,
    getMcToggle: () => mcToggle,
    onRun: () => { onRunCallsSeen++; },
  };
  render(
    <MantineProvider>
      <RunsBar {...props} onRun={record.onRun} onMcToggle={(v) => { mcToggle = v; }} />
    </MantineProvider>,
  );
  return record;
}

describe('RunsBar one-run flow (roadmap 2e)', () => {
  it('shows exactly the two controls: ▶ Run and the ± Randomness switch', () => {
    Harness();
    expect(screen.getByRole('button', { name: /Run/ })).toBeTruthy();
    expect(screen.getByRole('switch')).toBeTruthy(); // the MC switch input
    expect(screen.getByText(/± Randomness \(MC\)/)).toBeTruthy();
  });

  it('clicking Run calls onRun once (App decides nominal vs MC from the toggle)', () => {
    const h = Harness();
    fireEvent.click(screen.getByRole('button', { name: /Run/ }));
    expect(h.getOnRunCalls()).toBe(1);
  });

  it('toggling ± Randomness reports the new value', () => {
    const h = Harness();
    fireEvent.click(screen.getByRole('switch'));
    expect(h.getMcToggle()).toBe(true);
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
