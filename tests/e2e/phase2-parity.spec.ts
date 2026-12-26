import { expect, test, type Page } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile-390x844', width: 390, height: 844 },
  { name: 'desktop-1280x800', width: 1280, height: 800 },
];

async function assertNoOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

async function playTurnWithTutor(page: Page) {
  await page.locator('#btnTutor').click();
  const applyBtn = page.locator('#btnApplyTutor');
  if (await applyBtn.isVisible({ timeout: 500 }).catch(() => false)) {
    await applyBtn.click();
  } else {
    // Fallback: liquidate first hand tile if board has no legal moves
    await page.locator('[data-hand="0"]').click();
    await page.locator('#btnLiq').click();
  }
  await expect(page.locator('#btnCommit')).toBeEnabled();
  await page.locator('#btnCommit').click();
}

for (const vp of VIEWPORTS) {
  test(`Phase 2 parity on ${vp.name}: tour, tutorial, kids mode, UI tools`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/');
    await assertNoOverflow(page);

    // Welcome Goal Card + Primary School Mode toggle
    await expect(page.locator('#welcomeOverlay')).toBeVisible();
    await page.locator('#btnWelcomeKids').click();
    await expect(page.locator('#btnWelcomeKids')).toHaveText('ON');
    await expect(page.locator('#welcomeGoalBox')).toContainText('Robot Buddy');
    await expect(page.locator('#btnTutor')).toHaveText('Help Me!');
    await expect(page.locator('#btnCommit')).toHaveText('GO! NEXT TURN');

    // Toggle back to Standard and start 6-step Spotlight UI Tour
    await page.locator('#btnWelcomeKids').click();
    await expect(page.locator('#btnTutor')).toHaveText('Tutor');
    await page.locator('#btnStartTutorial').click();

    for (let step = 1; step <= 6; step++) {
      await expect(page.locator('#tourStepTag')).toHaveText(`SCREEN TOUR ${step} / 6`);
      await page.locator('#btnTourNext').click();
    }

    // Lesson 1: Solve L1 Filter Runoff Lock (already focused at 1,0)
    await expect(page.locator('#tutStepPill')).toHaveText('STEP 1/3');
    await page.locator('[data-hand="0"]').click(); // SCA-H1 snaps into focused lock 1,0
    await page.locator('#btnCommit').click();
    await expect(page.locator('#btnTutNext')).toBeVisible();
    await page.locator('#btnTutNext').click();

    // Lesson 2: Heal Blight (-1,2) with Meadow (hand 0)
    await expect(page.locator('#tutStepPill')).toHaveText('STEP 2/3');
    await page.locator('[data-hand="0"]').click();
    await page.locator('[data-hex="-1,2"]').click();
    await page.locator('#btnCommit').click();
    await expect(page.locator('#btnTutNext')).toBeVisible();
    await page.locator('#btnTutNext').click();

    // Lesson 3: Balance Tech bar & Teammate Ghost
    await expect(page.locator('#tutStepPill')).toHaveText('STEP 3/3');
    await page.locator('[data-hand="0"]').click();
    await page.locator('[data-hex="0,1"]').click();
    await page.locator('#btnCommit').click();
    await expect(page.locator('#btnTutNext')).toBeVisible();
    await page.locator('#btnTutNext').click();

    // Tutorial exits into full Site match
    const g = await page.evaluate(() => window.game);
    expect(g?.mode).toBe('site');
    expect(g?.hexCount).toBe(19);
    expect(g?.tutorial.active).toBe(false);
    await assertNoOverflow(page);

    // Check SFX/Mute, Kids indicator, Guide inside MatchMenuDrawer, plus Scout, Pivot Bot, and Score Compare modal
    await page.locator('#btnMenu').click();
    await expect(page.locator('#matchMenuDrawer')).toBeVisible();
    await expect(page.locator('#btnKids')).toHaveText('Kids: OFF');
    await page.locator('#btnMute').click();
    await expect(page.locator('#btnMute')).toHaveText('Mute');
    await page.locator('#btnMute').click();
    await expect(page.locator('#btnMute')).toHaveText('SFX');
    await page.locator('#btnGuide').click();
    await expect(page.locator('#fieldGuideModal')).toBeVisible();
    await page.locator('#btnCloseGuide').click();

    await page.locator('#btnScout').click();
    expect(await page.evaluate(() => window.game?.scout)).toBe(true);
    await page.locator('#btnScout').click();
    expect(await page.evaluate(() => window.game?.scout)).toBe(false);

    await page.locator('#btnPivot').click();
    await page.locator('#hudScore').click();
    await expect(page.locator('#scoreCompareModal')).toBeVisible();
    await page.locator('#btnCloseModal').click();

    expect(errors).toEqual([]);
  });
}

test('Full Tier 1 Site (8 turns) and Tier 2 Watershed (13 turns) reach Medal screen without deadlocks', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('#btnSkipToGame').click();

  // Play all 8 turns of Tier 1: Site
  let snap = await page.evaluate(() => window.game!);
  expect(snap.mode).toBe('site');
  expect(snap.maxTurns).toBe(8);
  expect(snap.hexCount).toBe(19);
  expect(snap.creditsA).toBe(6);

  for (let i = 0; i < 8; i++) {
    snap = await page.evaluate(() => window.game!);
    if (snap.over) break;
    await playTurnWithTutor(page);
  }
  await expect(page.locator('#endMatchModal')).toBeVisible();
  expect(await page.evaluate(() => window.game?.over)).toBe(true);
  await page.locator('#btnCloseEndModal').click();

  // Switch to Tier 2: Watershed (37 hexes, 13 turns, 6-slot dynamic market, 3 public grants)
  await page.locator('#btnMenu').click();
  await page.locator('#btnModeWater').click();
  snap = await page.evaluate(() => window.game!);
  expect(snap.mode).toBe('watershed');
  expect(snap.hexCount).toBe(37);
  expect(snap.maxTurns).toBe(13);
  expect(snap.creditsA).toBe(8);
  expect(snap.marketSlots.length).toBe(6);
  expect(snap.grantsCount).toBe(3);
  await assertNoOverflow(page);

  for (let i = 0; i < 13; i++) {
    snap = await page.evaluate(() => window.game!);
    if (snap.over) break;
    await playTurnWithTutor(page);
  }
  await expect(page.locator('#endMatchModal')).toBeVisible();
  expect(await page.evaluate(() => window.game?.over)).toBe(true);
  await expect(page.locator('#endMatchModal')).toContainText('Solo Medal:');

  expect(errors).toEqual([]);
});
