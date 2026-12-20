import { test, expect } from '@playwright/test';

/** Mobile UX guards (viewport 390×844 from playwright.config projects/devices).
 *  Regression guards for the phone rework:
 *  - the parameter tabs must stay on ONE horizontally scrollable line;
 *  - the Inputs/Results switch must span the full width and be sticky;
 *  - toolbar buttons collapse to icons (no label text) on phones;
 *  - docked bottom run bar stays single-row & compact, with expandable MC drawer;
 *  - Options menu and HelpTip tooltips stay completely inside the viewport;
 *  - charts and forms fit the viewport width with zero horizontal page overflow. */

test.describe('mobile layout', () => {
  test.skip(({ viewport }) => !viewport || viewport.width >= 720, 'phone-only checks');

  // wizard auto-open (roadmap v8) suppressed — e2e/wizard.spec.ts covers it
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      try { localStorage.setItem('buyvsrent.wizardSeen', '1'); } catch { /* ignore */ }
    });
  });

  test('parameter tabs are a single swipeable line', async ({ page }) => {
    await page.goto('/');
    // fresh sessions open the essentials card (roadmap 2b); open the full form
    await page.getByTestId('show-all-inputs').click();
    const list = page.locator('.param-tabs .mantine-Tabs-list');
    await expect(list).toBeVisible();
    const metrics = await page.evaluate(() => {
      const el = document.querySelector('.param-tabs .mantine-Tabs-list') as HTMLElement;
      return {
        flexWrap: getComputedStyle(el).flexWrap,
        overflowX: getComputedStyle(el).overflowX,
        clientHeight: el.clientHeight,
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
      };
    });
    expect(metrics.flexWrap).toBe('nowrap');
    expect(metrics.overflowX).toBe('auto');
    // content wider than the box ⇒ it actually scrolls instead of wrapping
    expect(metrics.scrollWidth).toBeGreaterThanOrEqual(metrics.clientWidth);
    // single line: roughly one tab high (a wrapped list would be ≥ 2 rows)
    expect(metrics.clientHeight).toBeLessThan(90);
  });

  test('bottom section nav is visible and docked (roadmap v9 C3a)', async ({ page }) => {
    await page.goto('/');
    const nav = page.locator('.bottom-nav');
    await expect(nav).toBeVisible();
    const m = await nav.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { width: r.width, viewport: window.innerWidth, bottom: window.innerHeight - r.bottom };
    });
    // spans the viewport and sits at the bottom edge
    expect(m.width).toBeGreaterThan(m.viewport * 0.9);
    expect(m.bottom).toBeLessThan(2);
    // all five destinations present
    for (const k of ['inputs', 'results', 'mc', 'compare', 'scenarios']) {
      await expect(page.getByTestId(`nav-${k}-mobile`)).toBeVisible();
    }
  });

  test('toolbar buttons hide their text labels on phones', async ({ page }) => {
    await page.goto('/');
    const label = page.locator('.toolbar .btn-text').first();
    await expect(label).toBeHidden();
  });

  test('run buttons are docked in a compact single row and MC settings expand on tap', async ({ page }) => {
    await page.goto('/');
    const bar = page.locator('.runs-bar');
    await expect(bar).toBeVisible();
    const m = await bar.evaluate((el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { position: s.position, bottom: r.bottom, height: r.height, viewport: window.innerHeight };
    });
    expect(m.position).toBe('fixed');
    expect(Math.abs(m.bottom - m.viewport)).toBeLessThan(2);
    expect(m.height).toBeLessThan(80);

    // Expanding MC settings reveals runs & seed inputs cleanly inside the bar
    await page.locator('.mc-opts-toggle').click();
    await expect(page.locator('.mc-drawer')).toBeVisible();
  });

  test('Options menu and HelpTip tooltips stay within the viewport', async ({ page }) => {
    await page.goto('/');
    // HelpTip on Global tab (short label near left edge)
    await page.locator('.help-mark').first().click();
    const tipBox = await page.locator('.help-tip.open .help-tooltip').boundingBox();
    expect(tipBox).toBeTruthy();
    expect(tipBox!.x).toBeGreaterThanOrEqual(0);
    expect(tipBox!.x + tipBox!.width).toBeLessThanOrEqual(390);
    expect(tipBox!.y + tipBox!.height).toBeLessThanOrEqual(844);
    await page.keyboard.press('Escape');

    // Options popover sheet
    await page.getByRole('button', { name: /Options/ }).click();
    const panelBox = await page.locator('.opt-panel').boundingBox();
    expect(panelBox).toBeTruthy();
    expect(panelBox!.x).toBeGreaterThanOrEqual(0);
    expect(panelBox!.x + panelBox!.width).toBeLessThanOrEqual(390);
    await page.locator('.opt-close').click();
    await expect(page.locator('.opt-panel')).toBeHidden();
  });

  test('charts and form fit the viewport width without horizontal overflow', async ({ page }) => {
    await page.goto('/');
    const formScrollW = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(formScrollW, 'inputs view must not overflow horizontally').toBeLessThanOrEqual(391);

    // results are live now (roadmap v9 C4): switch via the bottom nav,
    // no Run needed — the lazy Plotly chunk draws on first visibility
    await page.getByTestId('nav-results-mobile').click();
    await page.waitForSelector('.col-results:not([hidden]) .results');
    await page.waitForTimeout(1500);
    const m = await page.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      innerW: window.innerWidth,
      plotW: document.querySelector('.results .js-plotly-plot')?.getBoundingClientRect().width ?? null,
    }));
    // regression guard: charts drawn while hidden used Plotly's 700px default
    expect(m.scrollW, 'page must not scroll horizontally').toBeLessThanOrEqual(m.innerW + 1);
    if (m.plotW !== null) expect(m.plotW, 'chart must fit the viewport').toBeLessThanOrEqual(m.innerW + 1);
  });
});
