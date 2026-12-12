const { chromium } = require('playwright');
const base = (process.env.BASE || 'http://localhost:8090/'), OUT = (process.env.OUT || require('os').tmpdir() + '/');
const shots = process.argv[2] === 'shots';
(async () => {
  const b = await chromium.launch(); const bad = [], errors = [];
  const ck = (c, m) => { if (!c) bad.push(m); };
  for (const w of [1280, 390]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: shots ? 2 : 1 });
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(base + '#b/nomow/all/figures'); await p.waitForTimeout(600);
    const rows = await p.$$eval('.fig-table tbody tr', r => r.map(x => [...x.children].map(td => td.innerText.trim())));
    ck(rows.length === 16, w + ' rows ' + rows.length);
    ck(rows.every(r => r.length === 4 && r[0] && r[1] && r[2] && /^ص\s/.test(r[3])), w + ' empty cells ' + JSON.stringify(rows.filter(r => !(r[0] && r[1] && r[2] && /^ص\s/.test(r[3]))).map(r=>r[0].slice(0,20))));
    ck((await p.textContent('.fig-count')).includes('١٦'), w + ' count');
    ck((await p.textContent('.seg')).includes('جدول الأعلام') && (await p.textContent('.seg')).includes('من أنا؟'), w + ' seg');
    const freud = rows.find(r => r[0].includes('فرويد'));
    ck(freud && freud[0].includes('١٨٥٦–١٩٣٩م') && freud[0].includes('طبيب نمساوي') && freud[1].includes('التحليل النفسي') && freud[2].includes('مؤسس مدرسة التحليل النفسي'), w + ' freud ' + JSON.stringify(freud));
    const jung = rows.find(r => r[0].includes('يونج'));
    ck(jung && jung[0].includes('لم تذكر المذكرة ترجمة له') && jung[1].includes('عقدة إليكترا'), w + ' jung ' + JSON.stringify(jung));
    ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), w + ' overflow');
    if (w === 1280) {
      const lefts = await p.$$eval('.fig-table tbody tr:first-child td', t => t.map(x => Math.round(x.getBoundingClientRect().left)));
      ck(lefts[3] < lefts[2] && lefts[2] < lefts[1] && lefts[1] < lefts[0], 'column order ' + lefts);
    }
    if (shots) { await p.mouse.move(5, 890); await p.screenshot({ path: OUT + `figs_all_${w}.png` }); }
    await p.click('.fig-table tbody tr:first-child .sourcebtn'); await p.waitForTimeout(400);
    ck(await p.evaluate(() => document.getElementById('pageDlg').open), w + ' dialog');
    const t = await p.textContent('#pageTitle'); ck(/٢٢٨/.test(t), w + ' dialog page ' + t);
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await p.goto(base + '#b/nomow/attachment/figures'); await p.waitForTimeout(500);
    ck((await p.$$('.fig-table tbody tr')).length === 2, w + ' attachment rows');
    if (shots && w === 1280) { await p.mouse.move(5, 890); await p.screenshot({ path: OUT + 'figs_attachment_1280.png' }); }
    await p.click('[data-m="who"]'); await p.waitForTimeout(300);
    ck(!(await p.$('.fig-table')), w + ' who still shows table');
    await p.close();
  }
  console.log('bad', JSON.stringify(bad, null, 1)); console.log('errors', JSON.stringify(errors));
  await b.close();
})();
