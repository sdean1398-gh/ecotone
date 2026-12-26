import { expect, test, type Page } from '@playwright/test';

async function playTurnWithTutor(page: Page) {
  await page.locator('#btnTutor').click();
  const applyBtn = page.locator('#btnApplyTutor');
  if (await applyBtn.isVisible({ timeout: 500 }).catch(() => false)) {
    await applyBtn.click();
  } else {
    await page.locator('[data-hand="0"]').click();
    await page.locator('#btnLiq').click();
  }
  await expect(page.locator('#btnCommit')).toBeEnabled();
  await page.locator('#btnCommit').click();
}

test('Phase 3A: Daily Solo deterministic launch, localStorage persistence, and Share Result clipboard flow', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  // Check zero overflow with Daily pill visible
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  // Launch Daily Solo from Welcome Modal
  await page.locator('#btnWelcomeDaily').click();
  const initialSnap = await page.evaluate(() => window.game!);
  expect(initialSnap.mode).toBe('daily');
  expect(initialSnap.hexCount).toBe(37);
  expect(initialSnap.maxTurns).toBe(13);
  expect(initialSnap.dailyDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  const todayDate = initialSnap.dailyDate!;

  // Play all 13 turns to completion
  for (let i = 0; i < 13; i++) {
    const snap = await page.evaluate(() => window.game!);
    if (snap.over) break;
    await playTurnWithTutor(page);
  }
  await expect(page.locator('#endMatchModal')).toBeVisible();
  await expect(page.locator('#endMatchModal')).toContainText('DAILY RESTORATION COMPLETE!');

  // Verify Share Result copies spoiler-free summary to clipboard with toast confirmation
  await page.locator('#btnShareResult').click();
  await expect(page.locator('#toast')).toContainText('Score card copied to clipboard!');
  await expect(page.locator('#btnShareResult')).toHaveText('Copied ✓');
  const clipText = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipText).toContain('ECOTONE · Daily Solo');
  expect(clipText).toContain(todayDate);
  expect(clipText).toContain('VP');
  expect(clipText).toContain('Water');
  expect(clipText).toContain('Nature');
  expect(clipText).toContain('Tech');

  // Verify localStorage persistence across reload
  const storedRaw = await page.evaluate(() => localStorage.getItem('ecotone_daily_v1'));
  expect(storedRaw).toBeTruthy();
  const parsed = JSON.parse(storedRaw!);
  expect(parsed.completedDates[todayDate]).toBeTruthy();
  expect(parsed.currentStreak).toBeGreaterThanOrEqual(1);
  expect(typeof parsed.completedDates[todayDate].bestVP).toBe('number');

  await page.reload();
  await page.locator('#btnWelcomeDaily').waitFor({ state: 'visible' });
  await page.locator('#btnWelcomeDaily').click();
  await page.locator('#btnMenu').click();
  await expect(page.locator('#btnModeDaily')).toContainText('✓');
  await expect(page.locator('#btnModeDaily')).toContainText('1d');
  await page.locator('#btnCloseMenu').click();

  // Confirm deterministic seed gives exact same primary lock on relaunch
  const relaunchSnap = await page.evaluate(() => window.game!);
  expect(relaunchSnap.primaryLockKey).toBe(initialSnap.primaryLockKey);
  expect(relaunchSnap.handTiles).toEqual(initialSnap.handTiles);

  expect(errors).toEqual([]);
});
