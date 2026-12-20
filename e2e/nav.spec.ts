import { expect, test } from '@playwright/test';

/**
 * Section-navigation e2e (roadmap v9 C6): the persistent section nav (C3a)
 * switches between all five destinations. Runs in both desktop and mobile
 * projects; the mobile-only test uses the phone-only guard.
 * The wizard auto-open is suppressed here — e2e/wizard.spec.ts covers it.
 */

// wizard auto-open (roadmap v8) suppressed
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try { localStorage.setItem('buyvsrent.wizardSeen', '1'); } catch { /* ignore */ }
  });
});

test('section nav switches between all five destinations', async ({ page }) => {
  await page.goto('/');

  const isMobile = (page.viewportSize()?.width ?? 1280) < 720;
  const navId = (key: string) =>
    isMobile ? `nav-${key}-mobile` : `nav-${key}`;

  const destinations: Array<[string, string]> = [
    ['inputs', '.col-params'],
    ['results', '.col-results'],
    ['mc', '[data-testid="section-mc"]'],
    ['compare', '[data-testid="section-compare"]'],
    ['scenarios', '[data-testid="section-scenarios"]'],
  ];

  let prevSelector: string | null = null;
  for (const [key, selector] of destinations) {
    await page.getByTestId(navId(key)).click();
    await expect(page.locator(selector)).toBeVisible();
    if (prevSelector) {
      await expect(page.locator(prevSelector)).toBeHidden();
    }
    prevSelector = selector;
  }
});

test.describe('mobile bottom nav', () => {
  test.skip(({ viewport }) => !viewport || viewport.width >= 720, 'phone-only');

  test('mobile bottom nav is visible and the sidebar hidden', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.bottom-nav')).toBeVisible();
    await expect(page.locator('.side-nav')).toBeHidden();
    await page.getByTestId('nav-results-mobile').click();
    await expect(page.locator('.col-results')).toBeVisible();
  });
});
