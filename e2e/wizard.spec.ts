import { expect, test } from '@playwright/test';

/**
 * Wizard e2e (roadmap v8): auto-open on fresh visit, 5-step walkthrough,
 * finish onto results; toolbar button when auto-open is suppressed.
 * English is the default language. Runs in both desktop + mobile projects.
 */

test('wizard auto-opens on a fresh visit, walks 5 steps, and finishes onto results', async ({ page }) => {
  // Fresh visit: clear storage BEFORE any page script runs (addInitScript
  // avoids the race with the app's 250 ms autosave debounce).
  await page.addInitScript(() => {
    try { localStorage.clear(); } catch { /* ignore */ }
  });
  await page.goto('/');

  // Auto-open on fresh visit → step 1 visible.
  await expect(page.getByTestId('wizard-step-1')).toBeVisible();

  // Walk to the review step via Next (step count depends on the active
  // profile — default is 'standard', roadmap v9 C2b).
  for (let i = 0; i < 10; i++) {
    if (await page.getByTestId('wizard-finish').count()) break;
    await page.getByTestId('wizard-next').click();
  }

  // The review step shows the summary.
  await expect(page.getByTestId('wizard-summary')).toBeVisible();

  // Finish → modal closes, results column becomes visible.
  await page.getByTestId('wizard-finish').click();
  await expect(page.getByTestId('wizard-summary')).toBeHidden();
  await expect(page.locator('.col-results')).toBeVisible();
});

test('toolbar wizard button opens the wizard when auto-open is suppressed', async ({ page }) => {
  await page.addInitScript(() => {
    try { localStorage.setItem('buyvsrent.wizardSeen', '1'); } catch { /* ignore */ }
  });
  await page.goto('/');

  // Open via the toolbar button.
  await page.getByTestId('open-wizard').click();
  await expect(page.getByTestId('wizard-step-1')).toBeVisible();
});
