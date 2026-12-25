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

for (const vp of [
  { name: 'mobile-390x844', width: 390, height: 844 },
  { name: 'desktop-1280x800', width: 1280, height: 800 },
]) {
  test(`Phase 3B Basin (61-hex) on ${vp.name}: zoom/pan, Research Tree, Contracts`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/');

    // Launch Tier 3: Basin from Welcome Modal
    await page.locator('#btnWelcomeBasin').click();

    const initial = await page.evaluate(() => window.game!);
    expect(initial.mode).toBe('basin');
    expect(initial.hexCount).toBe(61);
    expect(initial.maxTurns).toBe(26);
    expect(initial.creditsA).toBe(10);

    // Zero horizontal overflow with all 4 mode pills & Basin Lab/Contracts strip
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    // Zoom controls update viewport
    await page.locator('#btnZoomIn').click();
    expect((await page.evaluate(() => window.game!.viewport.zoom))).toBeGreaterThan(1);
    await page.locator('#btnZoomOut').click();
    await page.locator('#btnZoomReset').click();
    expect((await page.evaluate(() => window.game!.viewport.zoom))).toBe(1);

    // Drag-to-pan updates panX/panY on #hexSvg
    const svgBox = (await page.locator('#hexSvg').boundingBox())!;
    await page.mouse.move(svgBox.x + svgBox.width / 2, svgBox.y + svgBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(svgBox.x + svgBox.width / 2 + 40, svgBox.y + svgBox.height / 2 + 24, {
      steps: 5,
    });
    await page.mouse.up();
    const afterPan = await page.evaluate(() => window.game!.viewport);
    expect(afterPan.panX).not.toBe(0);
    expect(afterPan.panY).not.toBe(0);
    await page.locator('#btnZoomReset').click();

    // Open Research Tree modal, fund R-H0 (6 Cr), close modal, commit turn -> R-H0 completes
    await page.locator('#btnOpenResearch').click();
    await expect(page.locator('#researchModal')).toBeVisible();
    await page.locator('[data-research-node="R-H0"]').click();
    expect(await page.evaluate(() => window.game!.research?.stagedA)).toBe('R-H0');
    await page.locator('#btnCloseResearch').click();

    await playTurnWithTutor(page);
    const afterT1 = await page.evaluate(() => window.game!);
    expect(afterT1.turn).toBe(2);
    expect(afterT1.research?.doneA).toContain('R-H0');

    // Open Contracts modal, sign first available contract, verify upfront credits & HUD tracker
    const crBefore = afterT1.creditsA;
    await page.locator('#btnOpenContracts').click();
    await expect(page.locator('#contractsModal')).toBeVisible();
    await page.locator('[data-contract-sign]').first().click();
    await expect(page.locator('#activeContractCard')).toBeVisible();
    await page.locator('#btnCloseContracts').click();

    const afterSign = await page.evaluate(() => window.game!);
    expect(afterSign.contracts?.activeA).not.toBeNull();
    expect(afterSign.creditsA).toBeGreaterThan(crBefore);
    await expect(page.locator('#btnOpenContracts')).toContainText('left');

    // Play 2 more turns cleanly with active contract & research done
    await playTurnWithTutor(page);
    await playTurnWithTutor(page);
    expect((await page.evaluate(() => window.game!.turn))).toBe(4);
    expect(errors).toEqual([]);
  });
}
