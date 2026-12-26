import { expect, test } from '@playwright/test';

const ALL_TILE_IDS = [
  'TER-01', 'TER-02', 'TER-03', 'HAZ-01', 'HAZ-02',
  'COM-H1', 'COM-H2', 'COM-B1', 'COM-B2', 'COM-T1', 'COM-T2',
  'SCA-H1', 'SCA-H2', 'SCA-B1', 'SCA-B2', 'SCA-T1', 'SCA-T2',
  'RES-H1', 'RES-H2', 'RES-B1', 'RES-B2', 'RES-T1', 'RES-T2',
];

const EXPECTED_ASSETS: { url: string; width: number; height: number }[] = [
  ...ALL_TILE_IDS.map((id) => ({ url: `/assets/tiles/${id}.webp`, width: 256, height: 256 })),
  ...['soil', 'river', 'blight', 'meadow'].map((t) => ({
    url: `/assets/terrain/${t}.webp`,
    width: 256,
    height: 256,
  })),
  { url: '/assets/ui/welcome-hero.webp', width: 640, height: 260 },
  ...['medal-bronze', 'medal-silver', 'medal-gold'].map((m) => ({
    url: `/assets/ui/${m}.webp`,
    width: 256,
    height: 256,
  })),
];

test('Hour 2 Gate 2: all 31 WebP assets return 200, decode cleanly, and render without 404/console errors', async ({
  page,
}) => {
  const errors: string[] = [];
  const badResponses: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 400) badResponses.push(`${res.status()} ${res.url()}`);
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  // 1. Welcome Hero Banner renders and decodes at 640x260
  const hero = page.locator('img[src="/assets/ui/welcome-hero.webp"]');
  await expect(hero).toBeVisible();
  const heroDims = await hero.evaluate((el: HTMLImageElement) => ({
    complete: el.complete,
    naturalWidth: el.naturalWidth,
    naturalHeight: el.naturalHeight,
  }));
  expect(heroDims).toEqual({ complete: true, naturalWidth: 640, naturalHeight: 260 });

  // 2. Verify all 31 WebP assets return HTTP 200 and decode to exact target dimensions
  const results = await page.evaluate(async (assets) => {
    return Promise.all(
      assets.map(async (asset) => {
        const res = await fetch(asset.url);
        const dims = await new Promise<{ complete: boolean; w: number; h: number }>((resolve) => {
          const img = new Image();
          img.onload = () => resolve({ complete: img.complete, w: img.naturalWidth, h: img.naturalHeight });
          img.onerror = () => resolve({ complete: false, w: 0, h: 0 });
          img.src = asset.url;
        });
        return { url: asset.url, status: res.status, expW: asset.width, expH: asset.height, ...dims };
      }),
    );
  }, EXPECTED_ASSETS);

  expect(results).toHaveLength(31);
  for (const r of results) {
    expect(r.status, `${r.url} HTTP status`).toBe(200);
    expect(r.complete, `${r.url} image decode`).toBe(true);
    expect(r.w, `${r.url} width`).toBe(r.expW);
    expect(r.h, `${r.url} height`).toBe(r.expH);
  }

  // 3. Visit Watershed (Tier 2), Basin (Tier 3), and complete an 8-turn Site match to EndMatch
  await page.locator('#btnSkipToGame').click();
  await page.locator('#btnMenu').click();
  await page.locator('#btnModeWater').click();
  await expect(page.locator('#hexSvg')).toBeVisible();

  await page.locator('#btnMenu').click();
  await page.locator('#btnModeBasin').click();
  await expect(page.locator('#btnOpenResearch')).toBeVisible();

  await page.locator('#btnMenu').click();
  await page.locator('#btnModeSite').click();
  for (let i = 0; i < 8; i++) {
    if (await page.evaluate(() => window.game!.over)) break;
    await page.locator('#btnTutor').click();
    const applyBtn = page.locator('#btnApplyTutor');
    if (await applyBtn.isVisible({ timeout: 500 }).catch(() => false)) {
      await applyBtn.click();
    } else {
      await page.locator('[data-hand="0"]').click();
      await page.locator('#btnLiq').click();
    }
    await page.locator('#btnCommit').click();
  }

  await expect(page.locator('#endMatchModal')).toBeVisible();
  const medalImg = page.locator('#endMatchModal img[src^="/assets/ui/medal-"]');
  if ((await medalImg.count()) > 0) {
    const medalDims = await medalImg.evaluate((el: HTMLImageElement) => ({
      complete: el.complete,
      naturalWidth: el.naturalWidth,
    }));
    expect(medalDims).toEqual({ complete: true, naturalWidth: 256 });
  }

  expect(badResponses).toEqual([]);
  expect(errors).toEqual([]);
});
