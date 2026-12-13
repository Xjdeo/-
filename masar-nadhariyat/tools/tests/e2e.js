#!/usr/bin/env node
/* اختبار شامل في المتصفح: كل المسارات لكل كتاب ونظرية ونشاط، على الحاسوب والهاتف.
   قائمة الأنشطة لكل نطاق تُقرأ من القائمة الجانبية (.act-item) وتُطابَق بما تقتضيه بيانات الكتاب؛
   والنشاط الموجود يُفتح بمساره، وغير الموجود يُحوَّل إلى البطاقة.
   الاستعمال: شغّل خادمًا من جذر الموقع (python3 -m http.server 8090) ثم: node tools/tests/e2e.js [http://localhost:8090/]
   الإخفاق سطر يبدأ بـ FAIL */
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:8090/';
const BOOKS = ['nomow', 'dhakaa'];
const TABS = ['card', 'map', 'stages', 'figures', 'table', 'bank', 'cases', 'practice', 'which'];
(async () => {
  const b = await chromium.launch();
  let fails = 0; const FAIL = (m) => { fails++; console.log('FAIL ' + m); };
  for (const width of [1280, 390]) for (const id of BOOKS) {
    const tag = `${id} ${width}`;
    const p = await b.newPage({ viewport: { width, height: 900 } });
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(base + '#b/' + id);
    await p.waitForFunction(id => window.MT && MT.books && MT.books[id], id); await p.waitForTimeout(300);
    // ما تقتضيه البيانات من أنشطة لكل نطاق (على شروط TABS[].when في app.js)، ليُطابَق بالقائمة المعروضة
    const want = await p.evaluate(id => {
      const B = MT.books[id], o = {};
      ['all'].concat(B.theories.map(t => t.id)).forEach(sc => {
        const ts = sc === 'all' ? B.theories : B.theories.filter(t => t.id === sc), inS = x => sc === 'all' || x.theory === sc;
        const qs = (B.questions || []).filter(inS).length, ex = (B.exercises || []).filter(inS).length, cs = (B.cases || []).filter(inS).length;
        o[sc] = ['card', 'map',
          ts.some(t => t.stages && t.stages.items && t.stages.items.length) && 'stages',
          ts.some(t => (t.figures || []).length) && 'figures',
          sc === 'all' && 'table', qs && 'bank', cs && 'cases', qs + ex && 'practice',
          sc === 'all' && (B.which || []).length && 'which'].filter(Boolean);
      });
      return o;
    }, id);
    const visit = async (r, expect) => {
      await p.goto(base + r); await p.waitForTimeout(80);
      const ok = await p.$('main h1'); if (!ok) FAIL(`${tag} ${r}: لا عنوان`);
      if (await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) FAIL(`${tag} ${r}: تمرير أفقي`);
      const now = await p.evaluate(() => location.hash);
      if (now !== expect) FAIL(`${tag} ${r}: انتقل إلى ${now} والمتوقع ${expect}`);
    };
    for (const r of ['#library', '#about', '#b/' + id]) await visit(r, r);
    for (const sc of Object.keys(want)) {
      const card = `#b/${id}/${sc}/card`;
      let menu = [];
      for (const tab of TABS) {
        const r = `#b/${id}/${sc}/${tab}`;
        await visit(r, tab === 'card' || menu.includes(tab) ? r : card);
        if (tab === 'card') {
          menu = await p.$$eval('.act-item', a => a.map(x => x.getAttribute('data-tab')));
          if (menu.join() !== want[sc].join()) FAIL(`${tag} ${card}: قائمة الأنشطة [${menu}] والمتوقع [${want[sc]}]`);
        }
      }
    }
    // الرابط القديم لبنك الأسئلة يُحوَّل إلى النشاط في «كل النظريات»، ولا زر له في الترويسة
    await p.goto(base + `#b/${id}/bank`); await p.waitForTimeout(120);
    if (await p.evaluate(() => location.hash) !== `#b/${id}/all/bank`) FAIL(`${tag} #b/${id}/bank: لم يُحوَّل`);
    if (await p.$('header [data-nav="bank"], header [data-act="bank"]')) FAIL(`${tag}: زر البنك باقٍ في الترويسة`);
    if (errs.length) FAIL(`${tag}: أخطاء في الصفحة: ${errs.slice(0, 5).join(' | ')}`);
    await p.close();
  }
  console.log(fails ? `${fails} FAIL` : 'ALL OK');
  await b.close();
  process.exit(fails ? 1 : 0);
})();
