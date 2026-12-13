// القائمة المنسدلة dd() للكتابين: الترقيم و«الكل» بـ«ك»، والمختار ذهبي بعلامة صح، ولوحة المفاتيح، والانفتاح إلى أعلى حين يضيق ما تحت الزر؛
// في شريط النطاق، ومرشحات بنك الأسئلة، وصفوف تمارين التوصيل (في سلّم المراحل وفي التدريب)، وصفوف «صنّف».
// القيم المتوقعة من بيانات الكتاب نفسها (books/<id>/data/book.js).
// الاستعمال (من جذر masar-nadhariyat، والخادم على 8090):  node tools/tests/dd.js [shots]
const { chromium } = require('playwright');
const path = require('path');
const base = (process.env.BASE || 'http://localhost:8090/'), OUT = (process.env.OUT || require('os').tmpdir() + '/');
const shots = process.argv[2] === 'shots';
const BOOKS = ['nomow', 'dhakaa'];
const AR = s => String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const nums = n => Array.from({ length: n }, (_, i) => AR(i + 1));
global.window = { MT: { books: {} } }; global.MT = window.MT;
BOOKS.forEach(id => require(path.join(__dirname, '../../books', id, 'data/book.js')));
const hasStages = t => !!(t.stages && t.stages.items && t.stages.items.length);
// تمارين التوصيل المولّدة من سلّم المراحل (كما في stageDrills() في js/app.js): ترتيب ثم العمر ثم الفضيلة ثم المستوى؛ m موضعها في أزرار السلّم
function stageMatches(t) {
  const s = t.stages, it = s.items, out = []; let m = 0;
  const add = (kind, pairs) => { m++; out.push({ id: 'st-' + t.id + '-' + kind, t, m, pairs }); };
  const age = it.filter(x => x.age), vir = it.filter(x => x.virtue);
  if (age.length >= 3) add('age', age.map(x => [x.name, x.age]));
  if (vir.length >= 3) add('virtue', vir.map(x => [x.name, x.virtue]));
  if (s.groups && s.groups.length) add('group', it.map(x => [x.name, s.groups[x.group].name]));
  return out;
}
const most = (a, f) => a.reduce((x, y) => (x == null || f(y) > f(x) ? y : x), null);
const uniq = a => a.filter((v, i) => a.indexOf(v) === i);
(async () => {
  const b = await chromium.launch(); const bad = [], errors = [];
  const ck = (c, m) => { if (!c) bad.push(m); };
  for (const w of [1280, 390]) for (const id of BOOKS) {
    const B = MT.books[id], T = B.theories, N = T.length, tag = id + ' ' + w;
    // صفحة جديدة لكل كتاب؛ والانتقال بين الكتابين في جلسة واحدة يُفحص في آخر الملف
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: shots ? 2 : 1 });
    p.on('pageerror', e => errors.push(tag + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
    const shot = async n => { if (shots) await p.screenshot({ path: OUT + n }); };
    const hash = () => p.evaluate(() => location.hash);
    const inView = sel => p.$eval(sel, e => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.top >= 0; });
    // وأفقيًا: لا يخرج طرف القائمة عن الشاشة (في RTL لا يُمرَّر إلى ما خرج يمينًا، فيُقصّ)
    const inViewX = async (sel, m) => { const r = await p.$eval(sel, e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }); ck(r[0] >= 0 && r[1] <= w + 1, m + ' list off-screen horizontally ' + r.join('..') + ' (viewport 0..' + w + ')'); };
    const noOverflow = async what => ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), tag + ' overflow ' + what);
    await p.goto(base); await p.evaluate(() => localStorage.clear());
    // scope bar on the middle theory's card (nomow: attachment ٦)
    const M = T[Math.floor(N / 2)];
    await p.goto(base + `#b/${id}/${M.id}/card`); await p.waitForTimeout(500);
    ck(await p.evaluate(() => !document.querySelector('select')), tag + ' no native select');
    const sd = '.dd[data-dd="scope"]', btn = sd + ' .dd-btn';
    ck((await p.textContent(btn)).includes(AR(M.title)) && (await p.textContent(btn + ' .dd-n')) === AR(M.n), tag + ' button label');
    await p.click(btn); await p.waitForTimeout(150);
    ck(await p.isVisible(sd + ' .dd-list'), tag + ' list open');
    ck((await p.getAttribute(btn, 'aria-expanded')) === 'true', tag + ' aria-expanded');
    const sn = await p.$$eval(sd + ' .dd-opt .dd-n', a => a.map(x => x.textContent));
    ck(sn.join(',') === ['ك'].concat(T.map(t => AR(t.n))).join(','), tag + ' numbering ' + sn);
    ck(sn.join(',') === ['ك'].concat(nums(N)).join(','), tag + ' numbering ١…' + AR(N));
    const sl = await p.$$eval(sd + ' .dd-opt', a => a.map(x => x.getAttribute('data-v') + '|' + x.querySelector('.dd-l').textContent + '|' + [...x.querySelector('.dd-n').classList].filter(c => /^th-\d+$/.test(c)).join(' ')));
    ck(sl.join() === ['all|كل النظريات|'].concat(T.map(t => t.id + '|' + AR(t.title) + '|th-' + t.n)).join(), tag + ' scope items/hues ' + sl.map(x => x.split('|')[2]));
    const on = await p.$$eval(sd + ' .dd-opt.on', a => a.map(x => x.getAttribute('data-v')));
    ck(on.join() === M.id, tag + ' on ' + on);
    ck(await p.$eval(sd + ' .dd-opt.on .dd-ok', e => getComputedStyle(e).opacity === '1'), tag + ' check visible');
    ck(await p.$eval(sd + ' .dd-opt.on', e => getComputedStyle(e).backgroundColor === 'rgb(243, 224, 174)'), tag + ' gold');
    ck(await inView(sd + ' .dd-list'), tag + ' list in viewport');
    await inViewX(sd + ' .dd-list', tag + ' scope');
    await noOverflow('open');
    await p.mouse.move(1, 899); await p.waitForTimeout(100);
    await shot(`dd_scope_${id}_${w}.png`);
    // click another: highlight moves first, then navigates
    await p.click(`${sd} .dd-opt[data-v="${T[1].id}"]`); await p.waitForTimeout(80);
    ck((await p.$$eval(sd + ' .dd-opt.on', a => a.map(x => x.getAttribute('data-v')))).join() === T[1].id, tag + ' moved before nav');
    await p.waitForTimeout(500);
    ck((await hash()) === `#b/${id}/${T[1].id}/card`, tag + ' navigated ' + await hash());
    ck(!(await p.isVisible(sd + ' .dd-list')), tag + ' closed after pick');
    // keyboard
    await p.focus(btn); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(100);
    ck(await p.isVisible(sd + ' .dd-list'), tag + ' kb open');
    ck(await p.evaluate(() => document.activeElement.classList.contains('dd-list')), tag + ' focus in list');
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
    ck((await p.$eval(sd + ' .dd-opt.act', e => e.getAttribute('data-v'))) === T[3].id, tag + ' kb active');
    await p.keyboard.press('Home');
    ck((await p.$eval(sd + ' .dd-opt.act', e => e.getAttribute('data-v'))) === 'all', tag + ' kb home');
    await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    ck(!(await p.isVisible(sd + ' .dd-list')) && (await p.evaluate(() => document.activeElement.classList.contains('dd-btn'))), tag + ' esc closes, focus back');
    ck((await hash()) === `#b/${id}/${T[1].id}/card`, tag + ' esc no change');
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('End'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    ck((await hash()) === `#b/${id}/${T[N - 1].id}/card`, tag + ' kb enter ' + await hash());
    // click outside closes
    await p.click(btn); await p.waitForTimeout(100); await p.click('h1'); await p.waitForTimeout(100);
    ck(!(await p.isVisible(sd + ' .dd-list')), tag + ' outside closes');
    // disabled items on stages: the theories without stages
    const S = T.filter(hasStages), offX = T.filter(t => !hasStages(t)).map(t => t.id);
    await p.goto(base + `#b/${id}/${S[0].id}/stages`); await p.waitForTimeout(400);
    await p.click(btn); await p.waitForTimeout(100);
    const off = await p.$$eval(sd + ' .dd-opt.off', a => a.map(x => x.getAttribute('data-v')));
    ck(off.join() === offX.join(), tag + ' off items ' + off);
    if (offX.length) {
      await p.click(`${sd} .dd-opt[data-v="${offX[0]}"]`, { force: true }); await p.waitForTimeout(450);
      ck((await hash()) === `#b/${id}/${S[0].id}/stages`, tag + ' disabled not picked');
      await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    } else await p.click(btn);
    // all scope via list
    await p.click(btn); await p.click(sd + ' .dd-opt.all'); await p.waitForTimeout(450);
    ck((await hash()) === `#b/${id}/all/stages`, tag + ' all pick');
    ck((await p.textContent(btn + ' .dd-n')) === 'ك', tag + ' all badge');
    // match rows: pick option i+1 in row i; the last list must stay on screen (opens upward when short below)
    async function matchRows(x, nRows, nOpts, label) {
      const X = `[data-drill="${x}"]`, row = i => `${X} .dd[data-dd="mpick"][data-i="${i}"]`, lt = tag + ' ' + label;
      const rows = await p.$$(`${X} .dd[data-dd="mpick"]`);
      ck(rows.length === nRows && nRows >= 3, lt + ' mpick rows ' + rows.length + '/' + nRows);
      ck((await p.textContent(`${X} .dd[data-dd="mpick"] .dd-btn`)).includes('اختر…'), lt + ' placeholder');
      for (let i = 0; i < nRows; i++) {
        await p.click(row(i) + ' .dd-btn'); await p.waitForTimeout(60);
        if (i === nRows - 1) {
          ck(await inView(row(i) + ' .dd-list'), lt + ' last list in viewport');
          await inViewX(row(i) + ' .dd-list', lt + ' ' + x);
          const mn = await p.$$eval(row(i) + ' .dd-opt .dd-n', a => a.map(x => x.textContent));
          ck(mn.join(',') === nums(nOpts).join(','), lt + ' mpick numbering ' + mn);
          await p.mouse.move(1, 899); await p.waitForTimeout(80);
          await shot(`dd_${label}_${id}_${w}.png`);
        }
        await p.click(`${row(i)} .dd-opt:nth-child(${i + 1})`); await p.waitForTimeout(420);
        ck(await p.evaluate(s => document.activeElement && document.activeElement.closest(s) !== null, row(i)), lt + ' focus kept row ' + i);
      }
      ck(!(await p.$eval(`${X} [data-act="dcheck"]`, e => e.disabled)), lt + ' check enabled');
      await p.click(`${X} [data-act="dcheck"]`); await p.waitForTimeout(200);
      ck(await p.$$eval(`${X} .dd[data-dd="mpick"] .dd-btn`, a => a.every(x => x.disabled)), lt + ' disabled after check');
      await noOverflow(label);
      await shot(`dd_${label}_checked_${id}_${w}.png`);
    }
    // match drill in stages (the one with most rows, e.g. nomow psychosocial ages), where the book has one
    const SM = most([].concat(...S.map(stageMatches)), d => d.pairs.length);
    if (SM) {
      await p.goto(base + `#b/${id}/${SM.t.id}/stages`); await p.waitForTimeout(400);
      await p.click(`[data-act="stmode"][data-t="${SM.t.id}"][data-m="${SM.m}"]`); await p.waitForTimeout(300);
      await matchRows(SM.id, SM.pairs.length, uniq(SM.pairs.map(x => x[1])).length, 'match');
    }
    // match exercise in practice (the one with most pairs, e.g. dhakaa thurstone-m1)
    const PM = most(B.exercises.filter(x => x.type === 'match'), x => x.pairs.length);
    ck(!!PM, tag + ' has match exercise');
    if (PM) {
      await p.goto(base + `#b/${id}/${PM.theory}/practice`); await p.waitForTimeout(400);
      await p.click('[data-act="pmode"][data-m="match"]'); await p.waitForTimeout(300);
      await matchRows(PM.id, PM.pairs.length, uniq(PM.pairs.map(x => x[1])).length, 'pmatch');
    }
    // classify rows (the exercise with most categories): categories numbered in source order, a category repeats
    const KX = most(B.exercises.filter(x => x.type === 'classify'), x => x.categories.length);
    if (KX) {
      const X = `[data-drill="${KX.id}"]`, K = KX.categories, lt = tag + ' classify';
      await p.goto(base + `#b/${id}/${KX.theory}/practice`); await p.waitForTimeout(400);
      await p.click('[data-act="pmode"][data-m="classify"]'); await p.waitForTimeout(300);
      const di = await p.$$eval(`${X} .dd[data-dd="mpick"]`, a => a.map(x => x.getAttribute('data-i')));
      ck(di.length === KX.items.length, lt + ' rows ' + di.length + '/' + KX.items.length);
      ck(await p.$$eval(`${X} .dd[data-dd="mpick"] .dd-btn`, a => a.every(x => x.textContent.includes('اختر…'))), lt + ' placeholders');
      const row = i => `${X} .dd[data-dd="mpick"][data-i="${di[i]}"]`;
      await p.click(row(di.length - 1) + ' .dd-btn'); await p.waitForTimeout(100);
      ck(await inView(row(di.length - 1) + ' .dd-list'), lt + ' last list in viewport');
      await inViewX(row(di.length - 1) + ' .dd-list', lt + ' ' + KX.id);
      const kl = await p.$$eval(row(di.length - 1) + ' .dd-opt', a => a.map(x => x.querySelector('.dd-n').textContent + ' ' + x.querySelector('.dd-l').textContent));
      ck(kl.join('|') === K.map((c, i) => AR(i + 1) + ' ' + AR(c)).join('|'), lt + ' list ' + kl);
      await p.mouse.move(1, 899); await p.waitForTimeout(80);
      await shot(`dd_classify_${id}_${w}.png`);
      await p.keyboard.press('Escape'); await p.waitForTimeout(100);
      for (const i of [0, 1]) {
        await p.click(row(i) + ' .dd-btn'); await p.waitForTimeout(60);
        await p.click(`${row(i)} .dd-opt:nth-child(1)`); await p.waitForTimeout(420);
        ck(await p.evaluate(s => document.activeElement && document.activeElement.closest(s) !== null, row(i)), lt + ' focus kept row ' + i);
      }
      const cur = await p.$$eval(`${row(0)} .dd-cur, ${row(1)} .dd-cur`, a => a.map(x => x.textContent));
      ck(cur.length === 2 && cur.every(x => x === AR(K[0])), lt + ' category repeats ' + cur);
      await p.click(row(1) + ' .dd-btn'); await p.waitForTimeout(100);
      ck((await p.$$eval(row(1) + ' .dd-opt.on', a => a.map(x => x.getAttribute('data-v')))).join() === K[0], lt + ' on in list');
      await p.keyboard.press('Escape'); await p.waitForTimeout(100);
      ck(await p.$eval(`${X} [data-act="dcheck"]`, e => e.disabled), lt + ' check disabled until all rows');
      await noOverflow('classify');
    }
    // bank
    await p.goto(base + `#b/${id}/all/bank`); await p.waitForTimeout(400);
    ck((await p.$$('.btools .dd')).length === 2 && (await p.$$('.scopebar .dd')).length === 1, tag + ' bank dds');
    await p.click('.dd[data-dd="bankc"] .dd-btn'); await p.waitForTimeout(100);
    await inViewX('.dd[data-dd="bankc"] .dd-list', tag + ' bankc');
    const cats = B.categories || {}, ck0 = Object.keys(cats)[0];
    const cn = await p.$$eval('.dd[data-dd="bankc"] .dd-opt', a => a.map(x => x.querySelector('.dd-n').textContent + ' ' + x.querySelector('.dd-l').textContent));
    ck(cn[0].startsWith('ك') && cn[1].startsWith('١') && cn.length === 1 + Object.keys(cats).length, tag + ' cat list ' + cn);
    ck(cn.slice(1).join('|') === Object.keys(cats).map((k, i) => AR(i + 1) + ' ' + AR(cats[k])).join('|'), tag + ' cat labels ' + cn);
    await p.mouse.move(1, 899); await p.waitForTimeout(80);
    await shot(`dd_bank_${id}_${w}.png`);
    await p.click(`.dd[data-dd="bankc"] .dd-opt[data-v="${ck0}"]`); await p.waitForTimeout(450);
    ck((await p.textContent('.dd[data-dd="bankc"] .dd-btn')).includes(AR(cats[ck0])), tag + ' cat picked');
    ck(await p.evaluate(() => document.activeElement.closest('.dd[data-dd="bankc"]') !== null), tag + ' bank focus kept');
    await p.close();
  }
  // بين الكتابين في جلسة واحدة: تمرين توصيل بالمعرّف نفسه في الكتابين (مثل info-processing-m2) يعرض بدائل الكتاب المفتوح
  const [A, Z] = BOOKS.map(id => MT.books[id]);
  const X0 = A.exercises.find(x => x.type === 'match' && Z.exercises.some(y => y.id === x.id && y.type === 'match'));
  if (X0) {
    const X1 = Z.exercises.find(y => y.id === X0.id), tag = A.id + '→' + Z.id + ' 1280 ' + X0.id;
    const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
    p.on('pageerror', e => errors.push(tag + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
    await p.goto(base); await p.evaluate(() => localStorage.clear());
    for (const [bk, x] of [[A.id, X0], [Z.id, X1]]) {
      await p.goto(base + `#b/${bk}/${x.theory}/practice`); await p.waitForTimeout(500);
      await p.click('[data-act="pmode"][data-m="match"]'); await p.waitForTimeout(300);
      const X = `[data-drill="${x.id}"]`;
      const nr = (await p.$$(`${X} .dd[data-dd="mpick"]`)).length;
      await p.click(`${X} .dd[data-dd="mpick"][data-i="0"] .dd-btn`); await p.waitForTimeout(100);
      const got = await p.$$eval(`${X} .dd[data-dd="mpick"][data-i="0"] .dd-opt .dd-l`, a => a.map(e => e.textContent));
      const want = uniq(x.pairs.map(q => AR(q[1])));
      ck(nr === x.pairs.length && got.length === want.length && want.every(v => got.includes(v)), tag + ' in ' + bk + ': rows ' + nr + '/' + x.pairs.length + ', options ' + got.length + '/' + want.length + (got.length && !want.includes(got[0]) ? ' (from the other book)' : ''));
      await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    }
    await p.close();
  }
  await b.close();
  console.log('bad', JSON.stringify(bad)); console.log('errors', JSON.stringify(errors));
})();
