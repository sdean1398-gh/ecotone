import { chromium } from '@playwright/test';
const [,, out='screenshots/phase1-style-test.png', turns='4', w='390', h='844'] = process.argv;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
const bad = [];
p.on('console', m => m.type()==='error' && (console.log('ERR', m.text()), bad.push(m.text())));
p.on('response', r => r.status() >= 400 && (console.log('HTTP', r.status(), r.url()), bad.push(`${r.status()} ${r.url()}`)));
await p.goto('http://127.0.0.1:4173/');
await p.locator('#btnSkipToGame').click(); await p.locator('#btnModeWater').click();
for (let i=0;i<+turns;i++){
  await p.locator('#btnTutor').click();
  const a = p.locator('#btnApplyTutor');
  if (await a.isVisible({timeout:500}).catch(()=>false)) await a.click();
  else { await p.locator('[data-hand="0"]').click(); await p.locator('#btnLiq').click(); }
  await p.locator('#btnCommit').click(); await p.waitForTimeout(400);
}
await p.waitForTimeout(600);
const assetCheck = await p.evaluate(async () => {
  const urls = [
    '/assets/tiles/TER-01.webp', '/assets/tiles/TER-02.webp', '/assets/tiles/TER-03.webp',
    '/assets/tiles/HAZ-01.webp', '/assets/tiles/HAZ-02.webp',
    '/assets/tiles/COM-H1.webp', '/assets/tiles/COM-H2.webp', '/assets/tiles/COM-B1.webp',
    '/assets/tiles/COM-B2.webp', '/assets/tiles/COM-T1.webp', '/assets/tiles/COM-T2.webp',
    '/assets/tiles/SCA-H1.webp', '/assets/tiles/SCA-H2.webp', '/assets/tiles/SCA-B1.webp',
    '/assets/tiles/SCA-B2.webp', '/assets/tiles/SCA-T1.webp', '/assets/tiles/SCA-T2.webp',
    '/assets/tiles/RES-H1.webp', '/assets/tiles/RES-H2.webp', '/assets/tiles/RES-B1.webp',
    '/assets/tiles/RES-B2.webp', '/assets/tiles/RES-T1.webp', '/assets/tiles/RES-T2.webp',
    '/assets/terrain/soil.webp',
  ];
  const statuses = await Promise.all(urls.map(async (u) => {
    const r = await fetch(u);
    return { u, status: r.status, ok: r.ok };
  }));
  return {
    allOk: statuses.every((s) => s.ok),
    count: statuses.length,
    failed: statuses.filter((s) => !s.ok),
    clusterEdges: document.querySelectorAll('[data-cluster-edge]').length,
    hazardHalos: document.querySelectorAll('[data-overlay="hazard-halo"]').length,
  };
});
console.log('ASSETS', JSON.stringify(assetCheck));
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(150);
await p.screenshot({ path: out });
await b.close();
if (bad.length > 0 || !assetCheck.allOk) process.exit(1);
