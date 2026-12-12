const { chromium } = require('playwright');
const base = (process.env.BASE || 'http://localhost:8090/'), OUT = (process.env.OUT || require('os').tmpdir() + '/');
const shots = process.argv[2] === 'shots';
(async () => {
  const b = await chromium.launch(); const bad = [], errors = [];
  const ck = (c, m) => { if (!c) bad.push(m); };
  for (const w of [1280, 390]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: shots ? 2 : 1 });
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(base + '#b/nomow/all/table'); await p.waitForTimeout(500);
    ck((await p.textContent('main h1')).includes('كل النظريات') && (await p.textContent('main .eyebrow')).includes('الجدول الجامع'), w + ' heading');
    const rows = await p.$$eval('.sum-table tbody tr', r => r.map(x => [...x.children].map(c => c.innerText.trim())));
    ck(rows.length === 11 && rows.every(r => r.length === 5), w + ' rows ' + rows.length);
    ck(rows[0][0].includes('نظرية التحليل النفسي') && rows[0][1].includes('سيجموند فرويد') && rows[0][3].includes('الهو') && rows[0][4].includes('المرحلة الفمية'), w + ' row1');
    const dashFocus = rows.filter(r => r[2].replace(/^ما تركز عليه\s*/, '') === '—').length; ck(dashFocus === 3, w + ' focus dashes ' + dashFocus);
    const dashSt = rows.filter(r => r[4].replace(/^المراحل أو المستويات\s*/, '') === '—').length; ck(dashSt === 4, w + ' stage dashes ' + dashSt);
    ck((await p.$$('.act-item[data-tab="table"]')).length === 1, w + ' menu item');
    ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), w + ' overflow');
    const nums = await p.$$eval('.sum-table ol.sum-list li', a => a.length); ck(nums > 30, w + ' stage items ' + nums);
    if (shots) { await p.mouse.move(1, 899); await p.screenshot({ path: OUT + `sum_${w}.png` }); await p.evaluate(() => window.scrollTo(0, document.querySelectorAll('.sum-table tbody tr')[5].getBoundingClientRect().top + scrollY - 90)); await p.waitForTimeout(100); await p.screenshot({ path: OUT + `sum_mid_${w}.png` }); }
    await p.click('.sum-table tbody tr:nth-child(6) .sourcebtn'); await p.waitForTimeout(300);
    ck(await p.evaluate(() => document.getElementById('pageDlg').open), w + ' page dialog');
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    await p.click('.sum-table tbody tr:nth-child(6) .sum-t'); await p.waitForTimeout(300);
    ck((await p.evaluate(() => location.hash)) === '#b/nomow/attachment/card', w + ' title link ' + await p.evaluate(() => location.hash));
    ck(!(await p.$('.act-item[data-tab="table"]')), w + ' hidden in single scope');
    await p.goto(base + '#b/nomow/attachment/table'); await p.waitForTimeout(300);
    ck(/\/card$/.test(await p.evaluate(() => location.hash)), w + ' single scope redirects');
    await p.close();
  }
  await b.close();
  console.log('bad', JSON.stringify(bad)); console.log('errors', JSON.stringify(errors));
})();
