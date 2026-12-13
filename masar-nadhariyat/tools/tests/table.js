// الجدول الجامع في الكتابين على ١٢٨٠ و٣٩٠: القيم المتوقعة من بيانات الكتاب (MT.books[id])، مع مراسي الكتاب الأول كما كانت.
// الاستعمال (من جذر masar-nadhariyat، والخادم على 8090):  node tools/tests/table.js [shots]
const { chromium } = require('playwright');
const base = (process.env.BASE || 'http://localhost:8090/'), OUT = (process.env.OUT || require('os').tmpdir() + '/');
const shots = process.argv[2] === 'shots';
const BOOKS = ['nomow', 'dhakaa'];
const AR = s => String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const LBL = /^(النظرية|الرائدان|الرائد|الرواد|ما تركز عليه|المفاهيم الأساسية|المراحل أو المستويات)\s*/;
(async () => {
  const b = await chromium.launch(); const bad = [], errors = [];
  const ck = (c, m) => { if (!c) bad.push(m); };
  for (const w of [1280, 390]) for (const id of BOOKS) {
    const tag = id + ' ' + w;
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: shots ? 2 : 1 });
    p.on('pageerror', e => errors.push(tag + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
    await p.goto(base + `#b/${id}/all/table`);
    await p.waitForFunction(id => window.MT && MT.books && MT.books[id], id); await p.waitForTimeout(500);
    const D = await p.evaluate(id => MT.books[id].theories.map(t => {
      const c = t.card || {}, fs = c.founders || [], st = t.stages && t.stages.items || [];
      return { id: t.id, title: t.title, founders: fs.map(f => f.name), label: fs.length > 1 ? 'الرواد' : fs.length && /&/.test(fs[0].latin || '') ? 'الرائدان' : 'الرائد',
        focus: !!c.focus, concepts: (c.concepts || []).map(x => x.term), stages: st.map(x => x.name) };
    }), id);
    ck((await p.textContent('main h1')).includes('كل النظريات') && (await p.textContent('main .eyebrow')).includes('الجدول الجامع'), tag + ' heading');
    const rows = await p.$$eval('.sum-table tbody tr', r => r.map(x => [...x.children].map(c => c.innerText.trim())));
    ck(rows.length === D.length && rows.every(r => r.length === 5), tag + ' rows ' + rows.length);
    if (id === 'nomow') ck(rows[0][0].includes('نظرية التحليل النفسي') && rows[0][1].includes('سيجموند فرويد') && rows[0][3].includes('الهو') && rows[0][4].includes('المرحلة الفمية'), tag + ' row1');
    // كل صف يطابق نظريته: العنوان، والرواد أو الشرطة، وأول مفهوم، وأول مرحلة أو الشرطة، وعنوان خانة الرواد
    const labels = await p.$$eval('.sum-table tbody tr', r => r.map(x => x.children[1] && x.children[1].getAttribute('data-label')));
    D.forEach((t, i) => {
      const r = rows[i] || [], cell = k => (r[k] || '').replace(LBL, ''), miss = [];
      if (!cell(0).includes(AR(t.title))) miss.push('title');
      if (t.founders.length ? !t.founders.every(n => cell(1).includes(AR(n))) : cell(1) !== '—') miss.push('founders');
      if (labels[i] !== t.label) miss.push('label ' + labels[i]);
      if (t.concepts.length ? !cell(3).includes(AR(t.concepts[0])) : cell(3) !== '—') miss.push('concepts');
      if (t.stages.length ? !cell(4).includes(AR(t.stages[0])) : cell(4) !== '—') miss.push('stages');
      ck(!miss.length, `${tag} row${i + 1} ${t.id} ${miss.join(',')}`);
    });
    const dashFocus = rows.filter(r => r[2].replace(/^ما تركز عليه\s*/, '') === '—').length, wantFocus = D.filter(t => !t.focus).length;
    ck(dashFocus === wantFocus && (id !== 'nomow' || dashFocus === 3), tag + ' focus dashes ' + dashFocus);
    const dashSt = rows.filter(r => r[4].replace(/^المراحل أو المستويات\s*/, '') === '—').length, wantSt = D.filter(t => !t.stages.length).length;
    ck(dashSt === wantSt && (id !== 'nomow' || dashSt === 4), tag + ' stage dashes ' + dashSt);
    ck((await p.$$('.act-item[data-tab="table"]')).length === 1, tag + ' menu item');
    ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), tag + ' overflow');
    const nums = await p.$$eval('.sum-table ol.sum-list li', a => a.length), wantNums = D.reduce((s, t) => s + t.stages.length, 0);
    ck(nums === wantNums && (id !== 'nomow' || nums > 30), tag + ' stage items ' + nums);
    if (shots) { await p.mouse.move(1, 899); await p.screenshot({ path: OUT + `sum_${id}_${w}.png` }); await p.evaluate(i => window.scrollTo(0, document.querySelectorAll('.sum-table tbody tr')[i].getBoundingClientRect().top + scrollY - 90), Math.min(5, D.length - 1)); await p.waitForTimeout(100); await p.screenshot({ path: OUT + `sum_mid_${id}_${w}.png` }); }
    // صف في الوسط: زر صفحته يفتح الأصل، واسم نظريته يفتح بطاقتها (في الكتاب الأول: الصف السادس «نظرية التعلق»)
    const mid = Math.floor(D.length / 2), midRow = `.sum-table tbody tr:nth-child(${mid + 1})`;
    const midP = await p.getAttribute(midRow + ' .sourcebtn', 'data-p');
    await p.click(midRow + ' .sourcebtn'); await p.waitForTimeout(300);
    ck(await p.evaluate(() => document.getElementById('pageDlg').open), tag + ' page dialog');
    const pt = await p.textContent('#pageTitle'); ck(pt.includes(AR(midP)), tag + ' page dialog title ' + pt + ' want ' + midP);
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    await p.click(midRow + ' .sum-t'); await p.waitForTimeout(300);
    const want = `#b/${id}/${D[mid].id}/card`;
    ck((await p.evaluate(() => location.hash)) === want && (id !== 'nomow' || want === '#b/nomow/attachment/card'), tag + ' title link ' + await p.evaluate(() => location.hash));
    ck(!(await p.$('.act-item[data-tab="table"]')), tag + ' hidden in single scope');
    await p.goto(base + `#b/${id}/${D[mid].id}/table`); await p.waitForTimeout(300);
    ck(/\/card$/.test(await p.evaluate(() => location.hash)), tag + ' single scope redirects');
    await p.close();
  }
  await b.close();
  console.log('bad', JSON.stringify(bad)); console.log('errors', JSON.stringify(errors));
})();
