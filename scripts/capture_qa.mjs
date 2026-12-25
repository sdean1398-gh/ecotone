import { chromium } from '@playwright/test';

const BASE = 'http://127.0.0.1:4173/';
const bad = [];

async function checkOverflow(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  if (overflow > 0) bad.push(`OVERFLOW ${label}: +${overflow}px`);
  return overflow;
}

async function playTutorTurn(page) {
  await page.locator('#btnTutor').click();
  const apply = page.locator('#btnApplyTutor');
  if (await apply.isVisible({ timeout: 500 }).catch(() => false)) {
    await apply.click();
  } else {
    await page.locator('[data-hand="0"]').click();
    await page.locator('#btnLiq').click();
  }
  await page.locator('#btnCommit').click();
  await page.waitForTimeout(180);
}

async function snap(page, path, label) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(180);
  const ov = await checkOverflow(page, label);
  await page.screenshot({ path });
  console.log(`SHOT ${path} (overflow=${ov})`);
}

async function runForViewport(browser, tag, width, height) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && bad.push(`CONSOLE(${tag}): ${m.text()}`));
  page.on('pageerror', (e) => bad.push(`PAGEERR(${tag}): ${e.message}`));
  page.on('response', (r) => r.status() >= 400 && bad.push(`HTTP(${tag}) ${r.status()} ${r.url()}`));

  // Scene 1: Welcome Goal Card (with Hero Banner)
  await page.goto(BASE);
  await page.locator('img[src="/assets/ui/welcome-hero.webp"]').waitFor({ state: 'visible' });
  await page.waitForTimeout(250);
  await snap(page, `screenshots/qa-1-welcome-${tag}.png`, `welcome-${tag}`);

  // Scene 2: Tier 2 Watershed mid-match (clusters + foundation ring + partner ghost + meadow wash)
  await page.locator('#btnSkipToGame').click();
  await page.locator('#btnModeWater').click();
  let wsMetrics = { clusterEdges: 0, rings: 0, ghosts: 0 };
  for (let i = 0; i < 8; i++) {
    await playTutorTurn(page);
    wsMetrics = await page.evaluate(() => ({
      clusterEdges: document.querySelectorAll('[data-cluster-edge]').length,
      rings: document.querySelectorAll('[data-overlay="foundation-ring"]').length,
      ghosts: document.querySelectorAll('[data-overlay="partner-ghost"]').length,
    }));
    if (i >= 4 && wsMetrics.clusterEdges >= 1 && wsMetrics.rings >= 1 && wsMetrics.ghosts >= 1) {
      break;
    }
  }
  await page.waitForTimeout(450); // let maturation bloom settle cleanly
  console.log(`WATERSHED(${tag})`, JSON.stringify(wsMetrics));
  await snap(page, `screenshots/qa-2-watershed-${tag}.png`, `watershed-${tag}`);

  // Scene 3: Tier 3 Basin (61-hex board + Kids Mode Research & Contracts modals)
  await page.locator('#btnModeBasin').click();
  await page.locator('#btnKids').click();
  await playTutorTurn(page);
  await playTutorTurn(page);
  await page.waitForTimeout(450);
  await snap(page, `screenshots/qa-3-basin-board-${tag}.png`, `basin-board-${tag}`);

  await page.locator('#btnOpenResearch').click();
  await page.locator('#researchModal').waitFor({ state: 'visible' });
  await snap(page, `screenshots/qa-3-basin-kids-${tag}.png`, `basin-research-kids-${tag}`);
  await page.locator('#btnCloseResearch').click();

  if (tag === 'mobile') {
    await page.locator('#btnOpenContracts').click();
    await page.locator('#contractsModal').waitFor({ state: 'visible' });
    await page.locator('[data-contract-sign]').first().click();
    await page.locator('#activeContractCard').waitFor({ state: 'visible' });
    await snap(page, `screenshots/qa-3-contracts-kids-${tag}.png`, `basin-contracts-kids-${tag}`);
    await page.locator('#btnCloseContracts').click();
  }

  // Scene 4: End-of-Match Medal Screen (with illustrated Medallion + Share Result)
  await page.locator('#btnKids').click(); // back to Standard for crisp VP labels
  let gotMedal = false;
  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt < 3) {
      await page.locator('#btnModeSite').click();
    } else {
      await page.locator('#btnModeWater').click();
    }
    const maxT = attempt < 3 ? 8 : 13;
    for (let i = 0; i < maxT; i++) {
      if (await page.evaluate(() => Boolean(window.game && window.game.over))) break;
      await playTutorTurn(page);
    }
    await page.locator('#endMatchModal').waitFor({ state: 'visible' });
    const medalCount = await page.locator('#endMatchModal img[src^="/assets/ui/medal-"]').count();
    const score = await page.evaluate(() => window.game?.scoreA?.total ?? 0);
    console.log(`ENDMATCH(${tag}) attempt=${attempt + 1} score=${score} medalImgs=${medalCount}`);
    if (medalCount > 0) {
      gotMedal = true;
      break;
    }
    await page.locator('#btnCloseEndModal').click();
  }
  if (!gotMedal) {
    console.log(`WARN(${tag}): No Bronze+ medal reached in 5 attempts; capturing best end screen`);
  }
  await page.locator('#endMatchModal').waitFor({ state: 'visible' });
  await page.locator('#btnShareResult').waitFor({ state: 'visible' });
  await page.waitForTimeout(200);
  await snap(page, `screenshots/qa-4-endmatch-${tag}.png`, `endmatch-${tag}`);

  await context.close();
}

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
try {
  await runForViewport(browser, 'mobile', 390, 844);
  await runForViewport(browser, 'desktop', 1280, 800);
} finally {
  await browser.close();
}

if (bad.length > 0) {
  console.error('QA ISSUES:\n' + bad.join('\n'));
  process.exit(1);
}
console.log('ALL QA CAPTURES CLEAN');
