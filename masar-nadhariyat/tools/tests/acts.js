// اختبار قائمة الأنشطة للكتابين: الحاسوب (قائمة ظاهرة) والهاتف واللوحي (زر «الأنشطة» يفتح وينغلق)
// الأنشطة المتوقعة في كل نطاق تُستخرج من بيانات الكتاب بشروط TABS[].when في js/app.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), vm = require('vm');
const base = (process.env.BASE || 'http://localhost:8090/');
const shots = process.argv[2] === 'shots';
const OUT = (process.env.OUT || require('os').tmpdir() + '/');
const ROOT = path.join(__dirname, '..', '..');
const BOOKS = ['nomow', 'dhakaa'];
// بيانات الكتاب من books/<id>/data/book.js
function loadBook(id) {
  const ctx = { window: { MT: { books: {} } } }; ctx.MT = ctx.window.MT;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'books', id, 'data', 'book.js'), 'utf8'), ctx);
  return ctx.MT.books[id];
}
// نسخة من TABS في js/app.js: [المعرّف، العنوان، المجموعة] بترتيب العرض
const TABS = [
  ['card', 'بطاقة النظرية', 'learn'], ['map', 'خريطة المفاهيم', 'learn'], ['stages', 'سلّم المراحل', 'learn'],
  ['figures', 'الأعلام والنظريات', 'learn'], ['table', 'الجدول الجامع', 'learn'],
  ['bank', 'بنك الأسئلة', 'train'], ['cases', 'المواقف التطبيقية', 'train'], ['practice', 'التدريب والتمارين', 'train'], ['which', 'أي نظرية؟', 'train']
];
const GROUPS = [['learn', 'تعلّم'], ['train', 'تدرّب']];
const label = id => TABS.find(x => x[0] === id)[1];
const hasStages = t => !!(t.stages && t.stages.items && t.stages.items.length);
function tabsOf(B, sc) {
  const ths = sc === 'all' ? B.theories : B.theories.filter(t => t.id === sc);
  const ins = x => sc === 'all' || x.theory === sc;
  const qs = (B.questions || []).filter(ins).length, ex = (B.exercises || []).filter(ins).length, cs = (B.cases || []).filter(ins).length;
  const ok = {
    card: true, map: true, stages: ths.some(hasStages), figures: ths.some(t => (t.figures || []).length > 0), table: sc === 'all',
    bank: qs > 0, cases: cs > 0, practice: qs + ex > 0, which: sc === 'all' && (B.which || []).length > 0
  };
  return TABS.filter(x => ok[x[0]]).map(x => x[0]);
}
// المجموعات كما ينبغي أن تظهر: [عنوانها، أنشطتها]، وتسقط المجموعة الفارغة
const groupsOf = tabs => GROUPS.map(g => [g[1], tabs.filter(id => TABS.find(x => x[0] === id)[2] === g[0])]).filter(g => g[1].length);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
(async () => {
  const b = await chromium.launch();
  const bad = [], errors = [];
  const ck = (c, m) => { if (!c) bad.push(m); };
  const indInfo = p => p.evaluate(() => {
    const a = document.querySelector('.act-item.active'), cs = getComputedStyle(a);
    return { tab: a.dataset.tab, n: document.querySelectorAll('.act-item.active').length, noLine: !document.querySelector('.acts-ind'), navy: cs.backgroundColor === 'rgb(27, 42, 74)', shadow: cs.boxShadow };
  });
  const listOf = p => p.$$eval('.acts-group', gs => gs.map(g => [g.querySelector('.nav-group').textContent.trim(), [...g.querySelectorAll('.act-item')].map(e => e.dataset.tab)]));
  for (const id of BOOKS) {
    const B = loadBook(id);
    if (!B) { bad.push(id + ': book data not loaded'); continue; }
    const noSt = B.theories.find(t => !hasStages(t)), withSt = B.theories.find(hasStages);
    const lastSt = B.theories.filter(hasStages).pop();
    const expAll = tabsOf(B, 'all');
    // الحاسوب: نطاق نظرية بلا سلم مراحل
    {
      const t = noSt, sc = t.id, exp = tabsOf(B, sc);
      const pick = exp.includes('practice') ? 'practice' : exp[exp.length - 1];
      const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
      p.on('pageerror', e => errors.push(id + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(id + ': ' + m.text()); });
      await p.goto(base + `#b/${id}/${sc}/card`); await p.waitForTimeout(500);
      ck(!(await p.isVisible('.acts-toggle')), `${id} desktop: toggle visible`);
      const n = await p.$$eval('.act-item', x => x.map(e => [e.dataset.tab, e.querySelector('svg.tic path, svg.tic rect, svg.tic circle') ? 1 : 0]));
      ck(same(n.map(x => x[0]), exp) && n.every(x => x[1]), `${id} desktop: items/icons ${sc} ${JSON.stringify(n)} expected ${JSON.stringify(exp)}`);
      const gs = await listOf(p);
      ck(same(gs, groupsOf(exp)), `${id} desktop: groups ${sc} ${JSON.stringify(gs)} expected ${JSON.stringify(groupsOf(exp))}`);
      // خانة الترتيب («أولًا»…) حيث للنظرية ترتيب في المصدر، وإلا فالصنف no-ord بلا .ctx-name
      const ctx = await p.evaluate(() => { const c = document.querySelector('.ctx'), nm = c && c.querySelector('.ctx-name'), st = c && c.querySelector('strong'); return { noOrd: !!c && c.classList.contains('no-ord'), name: nm ? nm.textContent : null, title: st ? st.textContent : null }; });
      ck(t.ordinal ? (!ctx.noOrd && ctx.name !== null) : (ctx.noOrd && ctx.name === null), `${id} desktop: ctx ordinal ${sc} ${JSON.stringify(ctx)}`);
      ck(await p.isVisible(`.act-item[data-tab="${pick}"]`), `${id} desktop: list hidden`);
      let i = await indInfo(p);
      ck(i.tab === 'card' && i.n === 1 && i.noLine && i.navy && i.shadow === 'none', `${id} desktop: active card ` + JSON.stringify(i));
      ck((await p.getAttribute('.act-item[data-tab="card"]', 'aria-current')) === 'page', `${id} desktop: aria-current`);
      await p.click(`.act-item[data-tab="${pick}"]`);
      await p.waitForTimeout(90);
      await indInfo(p);
      await p.waitForTimeout(500);
      i = await indInfo(p);
      ck(await p.evaluate(() => location.hash) === `#b/${id}/${sc}/${pick}`, `${id} desktop: hash`);
      ck(i.tab === pick && i.n === 1 && i.noLine, `${id} desktop: active ${pick} ` + JSON.stringify(i));
      ck((await p.$$('.act-item.active')).length === 1, `${id} desktop: one active`);
      // نطاق «كل النظريات» على الحاسوب: القائمة كاملة بمجموعتيها
      await p.goto(base + `#b/${id}/all/card`); await p.waitForTimeout(400);
      const ga = await listOf(p);
      ck(same(ga, groupsOf(expAll)), `${id} desktop: groups all ${JSON.stringify(ga)} expected ${JSON.stringify(groupsOf(expAll))}`);
      if (shots && lastSt) { await p.goto(base + `#b/${id}/${lastSt.id}/map`); await p.waitForTimeout(600); await p.screenshot({ path: OUT + `acts_${id}_desktop_1280.png` }); }
      await p.close();
    }
    // الهاتف واللوحي
    const target = expAll.includes('cases') ? 'cases' : 'practice';
    for (const w of [390, 700]) {
      const P = `${id} ${w}`;
      const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: shots ? 2 : 1 });
      p.on('pageerror', e => errors.push(id + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(id + ': ' + m.text()); });
      await p.goto(base + `#b/${id}/all/card`); await p.waitForTimeout(500);
      ck(await p.isVisible('.acts-toggle'), P + ': toggle hidden');
      ck(!(await p.isVisible('.act-item[data-tab="map"]')), P + ': list not collapsed');
      ck((await p.textContent('.acts-cur')).includes(label('card')), P + ': toggle label');
      if (shots) await p.screenshot({ path: OUT + `acts_${id}_closed_${w}.png` });
      await p.click('.acts-toggle'); await p.waitForTimeout(450);
      ck((await p.getAttribute('.acts-toggle', 'aria-expanded')) === 'true', P + ': aria-expanded');
      ck(await p.isVisible('.act-item[data-tab="which"]') === expAll.includes('which'), P + ': which ' + (expAll.includes('which') ? 'not shown' : 'shown') + ' in all');
      const ga = await listOf(p);
      ck(same(ga, groupsOf(expAll)), `${P}: groups all ${JSON.stringify(ga)} expected ${JSON.stringify(groupsOf(expAll))}`);
      let i = await indInfo(p);
      ck(i.tab === 'card' && i.n === 1 && i.noLine && i.navy, P + ': active card ' + JSON.stringify(i));
      if (shots) await p.screenshot({ path: OUT + `acts_${id}_open_${w}.png` });
      await p.click(`.act-item[data-tab="${target}"]`);
      await p.waitForTimeout(120);
      ck(await p.isVisible(`.act-item[data-tab="${target}"]`), P + ': closed before the line moved');
      if (shots) await p.screenshot({ path: OUT + `acts_${id}_moving_${w}.png` });
      await p.waitForTimeout(800);
      ck(await p.evaluate(() => location.hash) === `#b/${id}/all/${target}`, P + ': hash');
      ck(!(await p.isVisible('.act-item[data-tab="map"]')), P + ': list did not close');
      ck((await p.getAttribute('.acts-toggle', 'aria-expanded')) === 'false', P + ': aria after close');
      ck((await p.textContent('.acts-cur')).includes(label(target)), P + ': toggle label after');
      if (shots) await p.screenshot({ path: OUT + `acts_${id}_after_${w}.png` });
      // يُفتح مرة أخرى والخط على النشاط الجديد، وEsc يغلقه ويعيد التركيز إلى الزر
      await p.click('.acts-toggle'); await p.waitForTimeout(450);
      i = await indInfo(p);
      ck(i.tab === target && i.n === 1 && i.noLine, P + ': reopen active ' + JSON.stringify(i));
      await p.keyboard.press('Escape'); await p.waitForTimeout(450);
      ck(!(await p.isVisible('.act-item[data-tab="map"]')), P + ': esc did not close');
      ck(await p.evaluate(() => document.activeElement && document.activeElement.classList.contains('acts-toggle')), P + ': focus after esc');
      // الضغط على النشاط الحالي يغلق القائمة دون انتقال
      await p.click('.acts-toggle'); await p.waitForTimeout(450);
      await p.click(`.act-item[data-tab="${target}"]`); await p.waitForTimeout(800);
      ck(!(await p.isVisible('.act-item[data-tab="map"]')), P + ': same item did not close');
      ck(await p.evaluate(() => location.hash) === `#b/${id}/all/${target}`, P + ': same item navigated');
      // فتح القائمة لا يعيد رسم الصفحة ولا يغيّر موضع التمرير
      await p.goto(base + `#b/${id}/all/practice`); await p.waitForTimeout(400);
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.click('.acts-toggle'); await p.waitForTimeout(400);
      ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), P + ': overflow');
      // نطاق نظرية فيها سلم المراحل
      if (withSt) {
        await p.goto(base + `#b/${id}/${withSt.id}/stages`); await p.waitForTimeout(400);
        ck((await p.textContent('.acts-cur')).includes(label('stages')), `${P}: stages label ${withSt.id}`);
        ck(!(await p.$('.act-item[data-tab="which"]')), `${P}: which in theory scope ${withSt.id}`);
        const exp = tabsOf(B, withSt.id), gt = await listOf(p);
        ck(same(gt, groupsOf(exp)), `${P}: groups ${withSt.id} ${JSON.stringify(gt)} expected ${JSON.stringify(groupsOf(exp))}`);
      } else bad.push(P + ': no theory with stages in data');
      // ونطاق نظرية بلا سلم مراحل: لا نشاط «سلّم المراحل»
      await p.goto(base + `#b/${id}/${noSt.id}/card`); await p.waitForTimeout(400);
      ck(!(await p.$('.act-item[data-tab="stages"]')), `${P}: stages in ${noSt.id}`);
      await p.close();
    }
  }
  console.log('bad', JSON.stringify(bad, null, 1));
  console.log('errors', JSON.stringify(errors));
  await b.close();
})();
