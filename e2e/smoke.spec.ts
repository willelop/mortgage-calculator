import { expect, test } from '@playwright/test';

/**
 * Smoke test (roadmap 3a): the app loads, computes, and stays console-clean.
 * English is the default language. No Plotly-heavy assertions (canvas
 * rendering is flaky in CI); we check that stat cards are filled in.
 * The wizard auto-open (roadmap v8) is suppressed here — e2e/wizard.spec.ts
 * covers it; these tests exercise the app underneath.
 */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try { localStorage.setItem('buyvsrent.wizardSeen', '1'); } catch { /* ignore */ }
  });
});

test('app loads, computes live, and produces results without console errors', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(String(err)));

  await page.goto('/');

  // Header (EN default), visible without scrolling
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Buy vs. Rent');

  // roadmap v9 (live single-flow): the nominal scenario recomputes live on
  // every edit — stat cards are filled on load, no Run click needed.
  const statValues = page.locator('.stat-value');
  await expect(statValues.first()).toBeVisible();
  const count = await statValues.count();
  expect(count).toBeGreaterThanOrEqual(5);
  const first = (await statValues.first().textContent()) ?? '';
  expect(first).toMatch(/€|EUR|\d/);

  // The ▶ Run Monte Carlo button exists in the MC section
  const runButton = page.locator('.runs-bar').getByRole('button', { name: /Run Monte Carlo/ });
  await expect(runButton).toBeVisible();

  // No console errors during the whole flow (ignore favicon 404s).
  const realErrors = consoleErrors.filter((e) => !/favicon|404/.test(e));
  expect(realErrors).toEqual([]);
});
