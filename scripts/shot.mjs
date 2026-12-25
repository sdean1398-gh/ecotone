import { chromium } from '@playwright/test';
const [,, out='screenshots/phase1-style-test.png', turns='4', w='390', h='844'] = process.argv;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', m => m.type()==='error' && console.log('ERR', m.text()));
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
await p.screenshot({ path: out });
await b.close();
