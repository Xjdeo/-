// جدول الأعلام و«من أنا؟» في الكتابين على ١٢٨٠ و٣٩٠: القيم المتوقعة من بيانات الكتاب (MT.books[id])، مع مراسي الكتاب الأول كما كانت.
// الاستعمال (من جذر masar-nadhariyat، والخادم على 8090):  node tools/tests/figs.js [shots]
const { chromium } = require('playwright');
const base = (process.env.BASE || 'http://localhost:8090/'), OUT = (process.env.OUT || require('os').tmpdir() + '/');
const shots = process.argv[2] === 'shots';
const BOOKS = ['nomow', 'dhakaa'];
const AR = s => String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const WS = s => String(s).replace(/\s+/g, ' ').trim();
(async () => {
  const b = await chromium.launch(); const bad = [], errors = [];
  const ck = (c, m) => { if (!c) bad.push(m); };
  for (const w of [1280, 390]) for (const id of BOOKS) {
    const tag = id + ' ' + w;
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: shots ? 2 : 1 });
    p.on('pageerror', e => errors.push(tag + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
    await p.goto(base + `#b/${id}/all/figures`);
    await p.waitForFunction(id => window.MT && MT.books && MT.books[id], id); await p.waitForTimeout(600);
    // الأعلام بترتيب العرض (النظريات ثم أعلام كل نظرية)، وما يُتوقع ظهوره من كل علم في صفه
    const D = await p.evaluate(id => {
      const B = MT.books[id], figs = [];
      B.theories.forEach(t => (t.figures || []).forEach(f => figs.push({ title: t.title, name: f.name, latin: f.latin || '', dates: f.dates || '',
        who: [f.origin, f.institution].filter(Boolean).join('، ') || f.field || '', idea: f.idea || '', text: f.contribution || f.explain || '', page: f.page, clues: (f.clues || []).length })));
      return { figs, theories: B.theories.map(t => ({ id: t.id, n: (t.figures || []).length, who: (t.figures || []).some(f => f.clues && f.clues.length) })) };
    }, id);
    const rows = await p.$$eval('.fig-table tbody tr', r => r.map(x => [...x.children].map(td => td.innerText.trim())));
    ck(rows.length === D.figs.length && (id !== 'nomow' || rows.length === 16), tag + ' rows ' + rows.length);
    ck(rows.every(r => r.length === 4 && r[0] && r[1] && r[2] && /^ص\s/.test(r[3])), tag + ' empty cells ' + JSON.stringify(rows.filter(r => !(r[0] && r[1] && r[2] && /^ص\s/.test(r[3]))).map(r=>r[0].slice(0,20))));
    ck((await p.textContent('.fig-count')).includes(AR(D.figs.length)) && (id !== 'nomow' || (await p.textContent('.fig-count')).includes('١٦')), tag + ' count');
    ck((await p.textContent('.seg')).includes('جدول الأعلام') && (await p.textContent('.seg')).includes('من أنا؟'), tag + ' seg');
    // كل صف يطابق علمه: الاسم واللاتيني والتاريخ والتعريف، ثم النظرية والفكرة، ثم ما يميزه، ثم الصفحة
    D.figs.forEach((f, i) => {
      const r = (rows[i] || []).map(WS), miss = [];
      if (!r[0] || !r[0].includes(AR(f.name))) miss.push('name');
      if (f.latin && !(r[0] || '').includes(f.latin)) miss.push('latin');
      if (f.dates && !(r[0] || '').includes(AR(f.dates))) miss.push('dates');
      if (f.who && !(r[0] || '').includes(WS(AR(f.who)))) miss.push('who');
      if (!(r[1] || '').includes(AR(f.title)) || (f.idea && !r[1].includes(WS(AR(f.idea))))) miss.push('theory');
      if (!(r[2] || '').includes(WS(AR(f.text)).slice(0, 60))) miss.push('text');
      if ((r[3] || '') !== 'ص ' + AR(f.page)) miss.push('page');
      ck(!miss.length, `${tag} fig${i + 1} ${f.name} ${miss.join(',')}`);
    });
    const dated = await p.$$eval('.fig-table .fig-dates', a => a.length);
    ck(dated === D.figs.filter(f => f.dates).length, tag + ' dates ' + dated);
    if (id === 'nomow') {
      const freud = rows.find(r => r[0].includes('فرويد'));
      ck(freud && freud[0].includes('١٨٥٦–١٩٣٩م') && freud[0].includes('طبيب نمساوي') && freud[1].includes('التحليل النفسي') && freud[2].includes('مؤسس مدرسة التحليل النفسي'), tag + ' freud ' + JSON.stringify(freud));
      const jung = rows.find(r => r[0].includes('يونج'));
      ck(jung && jung[0].includes('لم تذكر المذكرة ترجمة له') && jung[1].includes('عقدة إليكترا'), tag + ' jung ' + JSON.stringify(jung));
    }
    ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), tag + ' overflow');
    if (w === 1280) {
      const lefts = await p.$$eval('.fig-table tbody tr:first-child td', t => t.map(x => Math.round(x.getBoundingClientRect().left)));
      ck(lefts[3] < lefts[2] && lefts[2] < lefts[1] && lefts[1] < lefts[0], tag + ' column order ' + lefts);
    }
    if (shots) { await p.mouse.move(5, 890); await p.screenshot({ path: OUT + `figs_all_${id}_${w}.png` }); }
    await p.click('.fig-table tbody tr:first-child .sourcebtn'); await p.waitForTimeout(400);
    ck(await p.evaluate(() => document.getElementById('pageDlg').open), tag + ' dialog');
    const t = await p.textContent('#pageTitle'); ck(t.includes(AR(D.figs[0].page)) && (id !== 'nomow' || /٢٢٨/.test(t)), tag + ' dialog page ' + t);
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    // نظرية بلا علم ذي قرائن: الجدول وحده بلا «من أنا؟»
    for (const th of D.theories.filter(x => x.n && !x.who)) {
      await p.goto(base + `#b/${id}/${th.id}/figures`); await p.waitForTimeout(400);
      ck(!(await p.$('.seg')) && (await p.$$('.fig-table tbody tr')).length === th.n, tag + ' ' + th.id + ' no-clue scope');
    }
    // نظرية بأكثر من علم وفيها «من أنا؟» (في الكتاب الأول «نظرية التعلق» كما كان)
    const one = id === 'nomow' ? D.theories.find(x => x.id === 'attachment') : D.theories.find(x => x.n > 1 && x.who);
    await p.goto(base + `#b/${id}/${one.id}/figures`); await p.waitForTimeout(500);
    ck((await p.$$('.fig-table tbody tr')).length === one.n && (id !== 'nomow' || one.n === 2), tag + ' ' + one.id + ' rows');
    if (shots && w === 1280) { await p.mouse.move(5, 890); await p.screenshot({ path: OUT + `figs_${one.id}_${id}_1280.png` }); }
    await p.click('[data-m="who"]'); await p.waitForTimeout(300);
    ck(!(await p.$('.fig-table')), tag + ' who still shows table');
    ck((await p.$$('.who .clues li')).length >= 1, tag + ' who without clues');
    await p.close();
  }
  console.log('bad', JSON.stringify(bad, null, 1)); console.log('errors', JSON.stringify(errors));
  await b.close();
})();
