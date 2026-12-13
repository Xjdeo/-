#!/usr/bin/env node
/* اختبار شامل في المتصفح: كل المسارات لكل نظرية ونشاط، على الحاسوب والهاتف.
   الاستعمال: شغّل خادمًا من جذر الموقع (python3 -m http.server 8090) ثم: node tools/tests/e2e.js [http://localhost:8090/]
   الإخفاق سطر يبدأ بـ FAIL */
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:8090/';
(async () => {
  const b = await chromium.launch();
  let fails = 0; const FAIL = (m) => { fails++; console.log('FAIL ' + m); };
  for (const width of [1280, 390]) {
    const p = await b.newPage({ viewport: { width, height: 900 } });
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(base + '#b/nomow'); await p.waitForTimeout(300);
    const theories = await p.evaluate(() => MT.books.nomow.theories.map(t => t.id));
    const tabs = ['card', 'map', 'stages', 'figures', 'table', 'bank', 'cases', 'practice', 'which'];
    const routes = ['#library', '#about', '#b/nomow'];
    ['all'].concat(theories).forEach(t => tabs.forEach(tab => routes.push(`#b/nomow/${t}/${tab}`)));
    for (const r of routes) {
      await p.goto(base + r); await p.waitForTimeout(80);
      const ok = await p.$('main h1'); if (!ok) FAIL(`${width} ${r}: لا عنوان`);
      if (await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) FAIL(`${width} ${r}: تمرير أفقي`);
      const hidden = await p.evaluate(() => location.hash);
      if (hidden !== r && !/\/card$/.test(hidden)) FAIL(`${width} ${r}: انتقل إلى ${hidden}`);
    }
    // الرابط القديم لبنك الأسئلة يُحوَّل إلى النشاط في «كل النظريات»، ولا زر له في الترويسة
    await p.goto(base + '#b/nomow/bank'); await p.waitForTimeout(120);
    if (await p.evaluate(() => location.hash) !== '#b/nomow/all/bank') FAIL(`${width} #b/nomow/bank: لم يُحوَّل`);
    if (await p.$('header [data-nav="bank"], header [data-act="bank"]')) FAIL(`${width}: زر البنك باقٍ في الترويسة`);
    if (errs.length) FAIL(`${width}: أخطاء في الصفحة: ${errs.slice(0, 5).join(' | ')}`);
    await p.close();
  }
  console.log(fails ? `${fails} FAIL` : 'ALL OK');
  await b.close();
  process.exit(fails ? 1 : 0);
})();
