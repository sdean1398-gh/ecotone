import { expect, test } from '@playwright/test';

test('Hour 2 Phase 3: Basin pan-drag guard, tactile overlays, reduced-motion, and Tier 3 Kids Mode copy', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  // Launch Tier 3: Basin (61-hex)
  await page.locator('#btnWelcomeBasin').click();
  expect((await page.evaluate(() => window.game!.mode))).toBe('basin');
  expect((await page.evaluate(() => window.game!.hexCount))).toBe(61);

  // Ambient river shimmer overlay renders on river hexes
  const shimmerCount = await page.locator('[data-overlay="river-shimmer"]').count();
  expect(shimmerCount).toBeGreaterThan(0);

  // Reduced-motion check disables ambient shimmer animation
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reducedAnim = await page
    .locator('.river-shimmer')
    .first()
    .evaluate((el) => getComputedStyle(el).animationName);
  expect(reducedAnim).toBe('none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  // Pan-drag guard: dragging > 8px starting on a legal empty hex pans without staging a tile
  await page.locator('[data-hand="0"]').click();
  const legalHex = page.locator('[data-hex][data-legal="true"]').first();
  await expect(legalHex).toBeVisible();
  const box = (await legalHex.boundingBox())!;
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 28, startY + 18, { steps: 6 });
  await page.mouse.up();

  const afterDrag = await page.evaluate(() => ({
    panX: window.game!.viewport.panX,
    staged: window.game!.staged,
  }));
  expect(afterDrag.panX).not.toBe(0);
  expect(afterDrag.staged).toBeNull();

  // Reset zoom and perform a direct 0px tap on a legal hex -> stages cleanly
  await page.locator('#btnZoomReset').click();
  await page.waitForTimeout(180);
  await page.locator('[data-hex][data-legal="true"]').first().click();
  const afterTap = await page.evaluate(() => window.game!.staged);
  expect(afterTap).not.toBeNull();

  // Commit staged tile -> Foundation countdown ring appears on the placed tile
  await page.locator('#btnCommit').click();
  const ringCount = await page.locator('[data-overlay="foundation-ring"]').count();
  expect(ringCount).toBeGreaterThan(0);

  // Tier 3 Primary School Mode audit
  await page.locator('#btnMenu').click();
  await page.locator('#btnKids').click();
  await expect(page.locator('#btnKids')).toHaveText('Kids: ON');
  await page.locator('#btnCloseMenu').click();

  // Research modal in Kids Mode
  await page.locator('#btnOpenResearch').click();
  const researchModal = page.locator('#researchModal');
  await expect(researchModal).toBeVisible();
  await expect(researchModal).toContainText('Team Science Lab');
  await expect(researchModal).toContainText('Water Lab');
  await expect(researchModal).toContainText('Nature Lab');
  await expect(researchModal).toContainText('Clean Tech Lab');
  await expect(researchModal).toContainText('Water Maps');
  await expect(researchModal).toContainText('Learn');
  await expect(researchModal).toContainText('Coins');
  const researchText = await researchModal.innerText();
  expect(researchText).not.toContain('Hydrologic Modeling');
  expect(researchText).not.toContain('Fund (');
  await page.locator('#btnCloseResearch').click();

  // Contracts modal in Kids Mode
  await page.locator('#btnOpenContracts').click();
  const contractsModal = page.locator('#contractsModal');
  await expect(contractsModal).toBeVisible();
  await expect(contractsModal).toContainText('Bonus Missions');
  await expect(contractsModal).toContainText('Available Missions');
  await expect(contractsModal).toContainText('Take Mission');
  await expect(contractsModal).toContainText('Coins');
  await expect(contractsModal).toContainText('Pts');
  const contractsText = await contractsModal.innerText();
  expect(contractsText).not.toContain('Strings-Attached Contracts');

  await page.locator('[data-contract-sign]').first().click();
  const activeCard = page.locator('#activeContractCard');
  await expect(activeCard).toBeVisible();
  await expect(activeCard).toContainText('ACTIVE MISSION:');
  await expect(activeCard).toContainText('Pts');
  await page.locator('#btnCloseContracts').click();
  await expect(page.locator('#btnOpenContracts')).toContainText('left');

  expect(errors).toEqual([]);
});
