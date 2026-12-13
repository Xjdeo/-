// ألوان النظريات (th-1 … th-N) وأقسام البطاقة، للكتابين: الطيّات ورؤوسها في «كل النظريات» (البطاقة والخريطة والسلّم)،
// وقائمة النظريات في صفحة الكتاب، ورقم النظرية في الشريط الجانبي، وجدول الأعلام، وتباين الألوان، وأقسام البطاقة لكل نظرية.
// القيم المتوقعة من بيانات الكتاب نفسها (books/<id>/data/book.js).
// الاستعمال (من جذر masar-nadhariyat، والخادم على 8090):  node tools/tests/hue.js [shots]
const { chromium } = require('playwright');
const path = require('path');
const base = (process.env.BASE || 'http://localhost:8090/'), OUT = (process.env.OUT || require('os').tmpdir() + '/');
const shots = process.argv[2] === 'shots';
const BOOKS = ['nomow', 'dhakaa'];
const AR = s => String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
global.window = { MT: { books: {} } }; global.MT = window.MT;
BOOKS.forEach(id => require(path.join(__dirname, '../../books', id, 'data/book.js')));
// التباين بين لونين كما يعيدهما getComputedStyle (rgb() أو color(srgb …) من color-mix)
const rgb = s => { let m = /^rgba?\(([^)]+)\)/.exec(s); if (m) return m[1].split(/[ ,/]+/).filter(Boolean).slice(0, 3).map(Number); m = /^color\(srgb ([^)]+)\)/.exec(s); return m ? m[1].split(/[ /]+/).slice(0, 3).map(x => Math.round(parseFloat(x) * 255)) : null; };
const lum = c => { const v = c.map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const contrast = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const hasStages = t => !!(t.stages && t.stages.items && t.stages.items.length);
const foundersLabel = fs => fs.length > 1 ? 'الرواد' : fs.length && /&/.test(fs[0].latin || '') ? 'الرائدان' : 'الرائد';
(async () => {
  const b = await chromium.launch(); const bad = [], errors = [];
  const ck = (c, m) => { if (!c) bad.push(m); };
  for (const w of [1280, 390]) for (const id of BOOKS) {
    const B = MT.books[id], T = B.theories, N = T.length, tag = id + ' ' + w;
    const thn = T.map(t => 'th-' + t.n);
    // صفحة جديدة لكل كتاب؛ والانتقال بين الكتابين في جلسة واحدة يُفحص في آخر الملف
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: shots ? 2 : 1 });
    p.on('pageerror', e => errors.push(tag + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
    // في الصفحة: __th(el) صنف لون النظرية على العنصر (th-n)، و__bg(el) الخلفية الظاهرة تحته
    await p.addInitScript(() => {
      window.__th = el => [...el.classList].filter(c => /^th-\d+$/.test(c)).join(' ');
      window.__bg = el => { for (; el; el = el.parentElement) { const c = getComputedStyle(el).backgroundColor; if (!/^rgba\(.*, 0\)$|^transparent$|\/ 0\)$/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
    });
    const noOverflow = async what => ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), tag + ' overflow ' + what);
    await p.goto(base); await p.evaluate(() => localStorage.clear());
    await p.goto(base + `#b/${id}/all/card`); await p.waitForTimeout(600);
    const folds = await p.$$eval('details[data-fold^="card:"]', d => d.map(x => { const n = x.querySelector('.t-num'), cs = getComputedStyle(n), sm = x.querySelector('summary'); return [x.open, getComputedStyle(x).borderInlineStartColor || getComputedStyle(x).borderRightColor, cs.backgroundColor, x.getAttribute('data-fold'), __th(x), n.textContent, cs.color, getComputedStyle(sm).color, __bg(sm)]; }));
    ck(folds.length === N && folds.every(f => !f[0]), tag + ' folds closed ' + folds.length + '/' + N);
    const cols = new Set(folds.map(f => f[2])); ck(cols.size === N, tag + ' distinct hues ' + cols.size + '/' + N);
    ck(folds.every(f => f[1] === f[2]), tag + ' border = badge color');
    ck(folds.map(f => f[3] + '|' + f[4] + '|' + f[5]).join() === T.map(t => 'card:' + t.id + '|th-' + t.n + '|' + AR(t.n)).join(), tag + ' fold order/hue class/number ' + folds.map(f => f[4] + ':' + f[5]));
    // التباين: الرقم الفاتح على لون النظرية، ورأس الطيّة بلون النظرية على خلفية الصفحة
    const lowNum = folds.filter(f => contrast(f[2], f[6]) < 5.5).map(f => f[4] + ' ' + contrast(f[2], f[6]).toFixed(2));
    ck(!lowNum.length, tag + ' badge contrast < 5.5 ' + lowNum);
    const lowHead = folds.filter(f => contrast(f[7], f[8]) < 4.5).map(f => f[4] + ' ' + contrast(f[7], f[8]).toFixed(2));
    ck(!lowHead.length, tag + ' fold head contrast < 4.5 ' + lowHead);
    const btn = '[data-act="foldall"]';
    ck((await p.textContent(btn)).includes('افتح الكل'), tag + ' label open');
    if (shots) await p.mouse.move(1, 899); await p.waitForTimeout(250); await p.screenshot({ path: OUT + `hue_closed_${id}_${w}.png` });
    await p.click(btn); await p.waitForTimeout(300);
    ck(await p.$$eval('details[data-fold^="card:"]', d => d.every(x => x.open)), tag + ' all opened');
    ck((await p.textContent(btn)).includes('اطوِ الكل'), tag + ' label close');
    await noOverflow('card all');
    // الرأس المفتوح: لون النظرية على خلفيتها الفاتحة
    const openHead = await p.$$eval('details[data-fold^="card:"] > summary', s => s.map(x => [__th(x.parentNode), getComputedStyle(x).color, __bg(x)]));
    const lowOpen = openHead.filter(o => !rgb(o[2]) || contrast(o[1], o[2]) < 4.5).map(o => o[0] + ' ' + o[2]);
    ck(!lowOpen.length, tag + ' open head contrast < 4.5 ' + lowOpen);
    if (shots) {
      await p.evaluate(sel => { const d = document.querySelector(sel); window.scrollTo(0, d.getBoundingClientRect().top + scrollY - 260); }, `details[data-fold="card:${T[1].id}"]`);
      await p.waitForTimeout(200); await p.mouse.move(1, 899); await p.waitForTimeout(250); await p.screenshot({ path: OUT + `hue_transition_${id}_${w}.png` });
    }
    // manual close one -> label back
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.click(`details[data-fold="card:${T[0].id}"] > summary`); await p.waitForTimeout(250);
    ck((await p.textContent(btn)).includes('افتح الكل'), tag + ' label after manual close');
    await p.click(btn); await p.waitForTimeout(200);
    ck(await p.$$eval('details[data-fold^="card:"]', d => d.every(x => x.open)), tag + ' reopen all');
    await p.click(btn); await p.waitForTimeout(200);
    ck(await p.$$eval('details[data-fold^="card:"]', d => d.every(x => !x.open)), tag + ' close all');
    // state survives rerender (switch selftest)
    await p.click(btn); await p.waitForTimeout(200);
    await p.goto(base + `#b/${id}/all/map`); await p.waitForTimeout(400);
    await p.goto(base + `#b/${id}/all/card`); await p.waitForTimeout(400);
    ck(await p.$$eval('details[data-fold^="card:"]', d => d.every(x => x.open)), tag + ' persists after nav');
    ck((await p.textContent(btn)).includes('اطوِ الكل'), tag + ' label persists');
    // map tab
    await p.goto(base + `#b/${id}/all/map`); await p.waitForTimeout(400);
    const mapf = await p.$$eval('details[data-fold^="map:"]', d => d.map(x => x.getAttribute('data-fold') + '|' + __th(x)));
    ck(mapf.length === N, tag + ' map folds ' + mapf.length + '/' + N);
    ck(mapf.join() === T.map(t => 'map:' + t.id + '|th-' + t.n).join(), tag + ' map hue classes');
    await p.click(btn); await p.waitForTimeout(250);
    ck(await p.$$eval('details[data-fold^="map:"]', d => d.every(x => x.open)), tag + ' map all open');
    ck(await p.$$eval('details[data-fold^="tbl:"]', d => d.every(x => !x.open)), tag + ' tables stay closed');
    await noOverflow('map');
    if (shots) { await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(100); await p.mouse.move(1, 899); await p.waitForTimeout(250); await p.screenshot({ path: OUT + `hue_map_${id}_${w}.png` }); }
    // single card: every theory, sections from its data; side panel number and ordinal
    for (const t of T) {
      const c = t.card || {}, tt = tag + ' ' + t.id;
      await p.goto(base + `#b/${id}/${t.id}/card`); await p.waitForTimeout(350);
      const heads = [];
      if (c.definition || c.focus) heads.push('التعريف');
      if (c.founders && c.founders.length) heads.push(foundersLabel(c.founders));
      if (c.concepts && c.concepts.length) heads.push('المفاهيم الأساسية');
      if (hasStages(t)) heads.push(AR(t.stages.title));
      if (c.applications && c.applications.length) heads.push(AR(B.appsTitle || 'التطبيقات التربوية'));
      const got = await p.$$eval('.sec-h', a => a.map(x => x.textContent));
      ck(got.join('|') === heads.join('|'), tt + ' sec heads ' + got.join('|') + ' ≠ ' + heads.join('|'));
      const nf = (c.founders || []).length, nc = (c.concepts || []).length, na = (c.applications || []).length;
      ck((await p.$$('.founder')).length === nf, tt + ' founders ' + nf);
      ck((await p.$$('.concept')).length === nc, tt + ' concepts ' + nc);
      const appn = await p.$$eval('.app-n', a => a.map(x => x.textContent));
      ck(appn.join(',') === Array.from({ length: na }, (_, i) => AR(i + 1)).join(','), tt + ' app nums ' + appn);
      ck(!!(await p.$('.def-focus')) === !!c.focus, tt + ' focus box ' + !!c.focus);
      ck((await p.$eval('.studycard', x => __th(x))) === 'th-' + t.n, tt + ' studycard hue');
      // الشريط الجانبي: رقم النظرية بلونها، وترتيبها («أولًا»…) حيث يرقّم المصدر النظريات
      const ctx = await p.$eval('.ctx', x => { const th = __th, n = x.querySelector('.ctx-num'), nm = x.querySelector('.ctx-name'); return { noOrd: x.classList.contains('no-ord'), hue: n && th(n), num: n && n.textContent, name: nm && nm.textContent, title: (x.querySelector('strong') || {}).textContent }; });
      ck(ctx.hue === 'th-' + t.n && ctx.num === AR(t.n), tt + ' side number ' + ctx.hue + ' ' + ctx.num);
      ck(t.ordinal ? (!ctx.noOrd && ctx.name === t.ordinal) : (ctx.noOrd && ctx.name == null), tt + ' side ordinal ' + JSON.stringify(ctx));
      ck(ctx.title === AR(t.title), tt + ' side title');
      if (w === 1280) ck(await p.isVisible('.ctx .ctx-num'), tt + ' side number visible');
      ck(!(await p.$(btn)), tt + ' no foldall single');
      await noOverflow('single ' + t.id);
    }
    // the richest card (founders + concepts + applications): shots and selftest
    const size = t => ['founders', 'concepts', 'applications'].reduce((s, k) => s + ((t.card || {})[k] || []).length, 0);
    const R = T.reduce((a, t) => size(t) > size(a) ? t : a, T[0]), rc = R.card || {};
    await p.goto(base + `#b/${id}/${R.id}/card`); await p.waitForTimeout(500);
    if (shots) {
      await p.mouse.move(1, 899); await p.waitForTimeout(250); await p.screenshot({ path: OUT + `hue_single_${id}_${w}.png` });
      await p.evaluate(() => { const s = document.querySelectorAll('.card-sec')[2]; window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 90); });
      await p.waitForTimeout(150); await p.mouse.move(1, 899); await p.waitForTimeout(250); await p.screenshot({ path: OUT + `hue_single2_${id}_${w}.png` });
    }
    // selftest mode still works in single
    await p.check('[data-chg="selftest"]'); await p.waitForTimeout(300);
    const nRev = (rc.definition || rc.focus ? 1 : 0) + (rc.concepts || []).length + (rc.applications || []).length;
    const rev = (await p.$$('.reveal button')).length;
    ck(rev > 5 && rev === nRev, tag + ' ' + R.id + ' selftest reveal ' + rev + '/' + nRev);
    await p.click('.def-box .reveal button'); await p.waitForTimeout(250);
    ck((await p.$$('.def-box .q-text')).length >= 1, tag + ' def revealed');
    await p.uncheck('[data-chg="selftest"]'); await p.waitForTimeout(200);
    // book page: theory list numbers and borders in each theory's hue
    await p.goto(base + `#b/${id}`); await p.waitForTimeout(400);
    const rows = await p.$$eval('.theory-list .theory-row', a => a.map(x => { const n = x.querySelector('.t-num'); return [__th(x), n.textContent, getComputedStyle(n).backgroundColor, getComputedStyle(x).borderInlineStartColor || getComputedStyle(x).borderRightColor]; }));
    ck(rows.length === N, tag + ' book rows ' + rows.length + '/' + N);
    ck(rows.map(r => r[0] + ':' + r[1]).join() === T.map(t => 'th-' + t.n + ':' + AR(t.n)).join(), tag + ' book row hues ' + rows.map(r => r[0]));
    ck(new Set(rows.map(r => r[2])).size === N, tag + ' book distinct hues ' + new Set(rows.map(r => r[2])).size);
    ck(rows.every(r => r[2] === r[3]), tag + ' book border = badge');
    ck(rows.every((r, i) => r[2] === folds[i][2]), tag + ' book hue = card fold hue');
    await noOverflow('book');
    if (shots) { await p.evaluate(() => { const s = document.querySelector('.theory-list'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 80); }); await p.waitForTimeout(100); await p.mouse.move(1, 899); await p.waitForTimeout(250); await p.screenshot({ path: OUT + `hue_book_${id}_${w}.png` }); }
    // stages (all): a block per theory with stages, head number and panel border in its hue
    await p.goto(base + `#b/${id}/all/stages`); await p.waitForTimeout(400);
    const S = T.filter(hasStages);
    const blocks = await p.$$eval('.th-block', a => a.map(x => { const n = x.querySelector('.fold-title .t-num'); return [__th(x), n && n.textContent, n && getComputedStyle(n).backgroundColor, getComputedStyle(x.querySelector('.stage-panel')).borderTopColor]; }));
    ck(blocks.map(x => x[0] + ':' + x[1]).join() === S.map(t => 'th-' + t.n + ':' + AR(t.n)).join(), tag + ' stage blocks ' + blocks.map(x => x[0]));
    ck(blocks.every(x => x[2] === x[3]), tag + ' stage border = badge');
    await noOverflow('stages');
    if (shots && w === 1280) await p.mouse.move(1, 899); await p.waitForTimeout(250); await p.screenshot({ path: OUT + `hue_stages_${id}_${w}.png` });
    // figures table: theory name in its hue
    await p.goto(base + `#b/${id}/all/figures`); await p.waitForTimeout(400);
    const figs = []; T.forEach(t => (t.figures || []).forEach(() => figs.push('th-' + t.n)));
    const fm = await p.$$eval('.fig-table .th-main', a => a.map(x => [__th(x), getComputedStyle(x).color, __bg(x)]));
    ck(fm.map(x => x[0]).join() === figs.join(), tag + ' fig hue classes ' + fm.map(x => x[0]));
    const fc = new Set(fm.map(x => x[1])).size, nft = T.filter(t => (t.figures || []).length).length;
    ck(fc === nft, tag + ' fig hues ' + fc + '/' + nft);
    const lowFig = fm.filter(x => contrast(x[1], x[2]) < 4.5).map(x => x[0] + ' ' + contrast(x[1], x[2]).toFixed(2));
    ck(!lowFig.length, tag + ' fig name contrast < 4.5 ' + lowFig);
    await p.close();
  }
  // بين الكتابين في جلسة واحدة: «افتح الكل» في الأول لا يفتح طيّة الثاني ذات المعرّف نفسه (مثل info-processing)، ويبقى عند العودة
  {
    const [A, Z] = BOOKS, tag = A + '→' + Z + ' 1280';
    const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
    p.on('pageerror', e => errors.push(tag + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
    await p.goto(base); await p.evaluate(() => localStorage.clear());
    const openFolds = () => p.$$eval('details[data-fold^="card:"]', d => d.filter(x => x.open).length);
    await p.goto(base + `#b/${A}/all/card`); await p.waitForTimeout(500);
    await p.click('[data-act="foldall"]'); await p.waitForTimeout(250);
    await p.goto(base + `#b/${Z}/all/card`); await p.waitForTimeout(600);
    const oz = await openFolds();
    ck(oz === 0, tag + ' folds open in ' + Z + ' after open-all in ' + A + ': ' + oz);
    await p.goto(base + `#b/${A}/all/card`); await p.waitForTimeout(500);
    const oa = await openFolds(), na = MT.books[A].theories.length;
    ck(oa === na, tag + ' ' + A + ' folds kept on return ' + oa + '/' + na);
    await p.close();
  }
  await b.close();
  console.log('bad', JSON.stringify(bad)); console.log('errors', JSON.stringify(errors));
})();
