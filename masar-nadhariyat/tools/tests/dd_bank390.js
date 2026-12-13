const { chromium } = require('playwright');
const OUT = (process.env.OUT || require('os').tmpdir() + '/');
(async () => {
  const b = await chromium.launch(); const bad = [], errors = [];
  for (const w of [390, 1280]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto((process.env.BASE || 'http://localhost:8090/') + '#b/nomow/all/bank'); await p.waitForTimeout(500);
    for (const k of ['scope', 'bankc', 'bankst']) {
      await p.click(`.dd[data-dd="${k}"] .dd-btn`); await p.waitForTimeout(120);
      const r = await p.$eval(`.dd[data-dd="${k}"] .dd-list`, e => { const r = e.getBoundingClientRect(); return [r.left, r.right, innerWidth]; });
      if (r[0] < 0 || r[1] > r[2]) bad.push(w + ' ' + k + ' ' + r);
      const wrapped = await p.$$eval(`.dd[data-dd="${k}"] .dd-opt`, a => a.filter(x => x.getBoundingClientRect().height > 50).length);
      if (k !== 'scope' && wrapped) bad.push(w + ' ' + k + ' wrapped ' + wrapped);
      await p.mouse.move(1, 899); await p.waitForTimeout(80);
      if (k !== 'scope') await p.screenshot({ path: OUT + `dd_${k}_${w}.png` });
      await p.keyboard.press('Escape'); await p.waitForTimeout(80);
    }
    await p.close();
  }
  await b.close(); console.log('bad', JSON.stringify(bad)); console.log('errors', JSON.stringify(errors));
})();
