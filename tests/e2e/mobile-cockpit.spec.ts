import { expect, test, type Page } from '@playwright/test';

async function assertZeroScroll(page: Page, label: string) {
  const m = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
    sh: document.documentElement.scrollHeight,
    ih: window.innerHeight,
  }));
  expect(m.sw, `${label} horizontal scrollWidth`).toBeLessThanOrEqual(m.iw);
  expect(m.sh, `${label} vertical scrollHeight`).toBeLessThanOrEqual(m.ih);
}

async function assertInViewport(page: Page, selector: string, label: string) {
  const box = await page.locator(selector).boundingBox();
  expect(box, `${label} (${selector}) visible box`).not.toBeNull();
  const vh = page.viewportSize()!.height;
  expect(box!.y, `${label} top >= 0`).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height, `${label} bottom <= ${vh}`).toBeLessThanOrEqual(vh + 1);
}

test('AAA mobile cockpit fits 390x660 with zero scroll across all 4 modes, tabs, and floating overlays', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.setViewportSize({ width: 390, height: 660 });
  await page.goto('/');
  await page.locator('#btnSkipToGame').click();

  // 1. Site (19): zero scroll, full cockpit visible inside 660px height
  await assertZeroScroll(page, 'site-390x660');
  for (const sel of ['#zoneTopBar', '#zonePillarRow', '#boardWrap', '[data-hand="0"]', '#btnTutor', '#btnCommit', '#btnPivot', '#btnScout']) {
    await assertInViewport(page, sel, `site ${sel}`);
  }
  const boardBoxSite = (await page.locator('#boardWrap').boundingBox())!;
  expect(boardBoxSite.height, 'Site board height >= 260').toBeGreaterThanOrEqual(260);

  // 2. Floating Tutor tip causes 0px shift to #btnCommit
  const commitBefore = (await page.locator('#btnCommit').boundingBox())!;
  await page.locator('#btnTutor').click();
  await expect(page.locator('#tutorCard')).toBeVisible();
  const commitAfter = (await page.locator('#btnCommit').boundingBox())!;
  expect(commitAfter.y).toBe(commitBefore.y);
  await assertZeroScroll(page, 'site-tutor-390x660');
  await page.locator('#btnDismissTutor').click();
  await expect(page.locator('#tutorCard')).toBeHidden();

  // 3. Hand <-> Shop tab switch produces 0px board height shift
  const boardBeforeTab = (await page.locator('#boardWrap').boundingBox())!.height;
  await page.locator('#btnTabShop').click();
  await expect(page.locator('#marketGrid [data-mkt]').first()).toBeVisible();
  const boardAfterShop = (await page.locator('#boardWrap').boundingBox())!.height;
  expect(boardAfterShop).toBe(boardBeforeTab);
  await assertZeroScroll(page, 'site-shop-390x660');

  // Hand tile selection reveals SELL / TRADE action pill in dock header
  await page.locator('#btnTabHand').click();
  await page.locator('[data-hand="0"]').click();
  await expect(page.locator('#btnLiq')).toBeVisible();

  // 4. Watershed (37): floating Grants chip & modal
  await page.locator('#btnMenu').click();
  await expect(page.locator('#matchMenuDrawer')).toBeVisible();
  for (const sel of ['#btnModeSite', '#btnModeWater', '#btnModeDaily', '#btnModeBasin', '#btnKids', '#btnMute', '#btnTutOpen', '#btnGuide', '#btnReset']) {
    await expect(page.locator(sel)).toBeVisible();
  }
  await page.locator('#btnModeWater').click();
  await assertZeroScroll(page, 'watershed-390x660');
  await assertInViewport(page, '#btnOpenGrants', 'watershed grants chip');
  await assertInViewport(page, '#btnCommit', 'watershed commit');
  await page.locator('#btnOpenGrants').click();
  await expect(page.locator('#grantsModal')).toBeVisible();
  expect(await page.locator('#grantsModal [data-gid]').count()).toBe(3);
  await page.locator('#btnCloseGrants').click();

  // 5. Daily Solo (37)
  await page.locator('#btnMenu').click();
  await page.locator('#btnModeDaily').click();
  await assertZeroScroll(page, 'daily-390x660');
  await assertInViewport(page, '#hudDailyGoal', 'daily goal');
  await assertInViewport(page, '#btnCommit', 'daily commit');

  // 6. Basin (61): Lab tab + floating Research/Contracts/Grants/Zoom/Scout chips
  await page.locator('#btnMenu').click();
  await page.locator('#btnModeBasin').click();
  await assertZeroScroll(page, 'basin-390x660');
  const basinBoardH = (await page.locator('#boardWrap').boundingBox())!.height;
  expect(basinBoardH, 'Basin board height >= 260').toBeGreaterThanOrEqual(260);
  await assertInViewport(page, '#btnOpenGrants', 'basin grants chip');
  await assertInViewport(page, '#btnOpenResearch', 'basin research chip');
  await assertInViewport(page, '#btnOpenContracts', 'basin contracts chip');
  await assertInViewport(page, '#btnZoomIn', 'basin zoom in');
  await assertInViewport(page, '#btnScout', 'basin scout');

  await page.locator('#btnTabLab').click();
  await expect(page.locator('#labGrid [data-mkt]').first()).toBeVisible();
  expect((await page.locator('#boardWrap').boundingBox())!.height).toBe(basinBoardH);
  await assertZeroScroll(page, 'basin-lab-390x660');

  expect(errors).toEqual([]);
});
