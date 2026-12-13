// اختبار بنك الأسئلة (نشاط في قائمة الأنشطة) في الكتابين: الجولات، والتدرب الحر، والمراجعة، والتصفية بالفئة والحالة، والتعليلات،
// وفصل التقدم بين الكتابين. الأعداد ومعرّفات الأسئلة والنظريات والفئات تُشتق من بيانات كل كتاب (books/<id>/data/book.js).
// الاستعمال (من جذر masar-nadhariyat، والخادم على 8090):  node tools/tests/bank.js [shots]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
async function pickDd(p, key, v) { await p.click(`.dd[data-dd="${key}"] .dd-btn`); await p.click(`.dd[data-dd="${key}"] .dd-opt[data-v="${v}"]`); await p.waitForTimeout(420); }
const SHOT = process.argv[2] || '';
const OUT = (process.env.OUT || require('os').tmpdir() + '/');
const BASE = process.env.BASE || 'http://localhost:8090/';
const BOOKS = ['nomow', 'dhakaa'];
const DATA = Object.fromEntries(BOOKS.map(id => {
  const s = fs.readFileSync(path.join(__dirname, '../../books/' + id + '/data/book.js'), 'utf8'); const w = { MT: { books: {} } };
  new Function('window', 'MT', s)(w, w.MT); return [id, w.MT.books[id]];
}));
const norm = s => s.replace(/\s+/g, ' ').trim();
const AR = s => String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const txt = s => norm(AR(s));   // النص كما يعرضه الموقع (أرقام مشرقية)
const countWord = n => n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : AR(n) + (n <= 10 ? ' أسئلة' : ' سؤالًا');
const whyNot = (q, i) => i === q.near ? q.nearWhy : (q.wrongWhy && q.wrongWhy[i]) || '';
(async () => {
  const b = await chromium.launch(); const errs = [], bad = [];
  const ok = (c, m) => { if (!c) bad.push(m); };
  let cur = '';
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });   // سياق واحد للكتابين، ليُفحص أن تقدم أحدهما لا يتسرب إلى الآخر
  p.on('pageerror', e => errs.push(cur + ' ' + e.message));
  const SNAP = {};   // سجل إجابات كل كتاب عند انتهاء اختباره
  for (const id of BOOKS) {
    cur = id;
    const B = DATA[id], QS = B.questions, TH = Object.fromEntries(B.theories.map(t => [t.id, t])), QIDS = new Set(QS.map(q => q.id));
    const nOf = tid => QS.filter(q => q.theory === tid).length;
    const CATS = Object.keys(B.categories || {}), catN = k => QS.filter(q => q.cat === k).length;
    const RN = Math.min(10, QS.length);                       // طول الجولة
    const JUMP = Math.min(20, QS.length);                     // رقم السؤال المقصود في الشبكة
    const SCOPE_T = B.theories[5].id;                         // nomow: attachment، dhakaa: sternberg
    const PRACT_T = B.theories[4].id;                         // nomow: cognitive، dhakaa: cattell (٤ أسئلة)
    const SMALL_T = B.theories.reduce((m, t) => nOf(t.id) < nOf(m.id) ? t : m).id;   // أقل النظريات أسئلة
    const CAT_S = CATS.reduce((m, k) => catN(k) < catN(m) ? k : m), CAT_L = CATS.reduce((m, k) => catN(k) > catN(m) ? k : m);
    const thLabel = q => txt(TH[q.theory].short || TH[q.theory].title);
    ok(QS.length > 0 && CATS.length > 0 && QS.every(q => B.categories[q.cat] && TH[q.theory]), id + ' data: questions, categories, theories');
    // — الرابط القديم، والبيانات المحمّلة في الصفحة هي بيانات الملف —
    await p.goto(BASE + '#b/' + id + '/bank'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => location.hash) === '#b/' + id + '/all/bank', id + ' old route redirects to all/bank');
    const live = await p.evaluate(id => { const x = MT.books[id]; return x ? [x.questions.length, Object.keys(x.categories || {}).join(), x.theories.map(t => t.id).join()] : null; }, id);
    ok(live && live[0] === QS.length && live[1] === CATS.join() && live[2] === B.theories.map(t => t.id).join(), id + ' page data matches book.js ' + live);
    // امسح تقدم هذا الكتاب وحده؛ تقدم الكتاب السابق يبقى ليُفحص أنه لا يتسرب
    await p.evaluate(id => Object.keys(localStorage).filter(k => k.startsWith('mt:' + id + ':')).forEach(k => localStorage.removeItem(k)), id); await p.reload(); await p.waitForTimeout(300);
    ok(await p.evaluate(id => localStorage.getItem('mt:' + id + ':answers'), id) === null, id + ' starts with no answers');
    for (const o of Object.keys(SNAP)) ok(await p.evaluate(o => localStorage.getItem('mt:' + o + ':answers'), o) === SNAP[o], id + ' clearing it keeps ' + o + ' answers');
    const cnt0 = norm(await p.$eval('.bcount', e => e.textContent));
    ok(norm(await p.$eval('.bcount strong', e => e.textContent)) === countWord(QS.length) && !cnt0.includes('أجبت عن'), id + ' count, nothing answered here (no leak from other book): ' + cnt0);
    // — مكانه في قائمة الأنشطة: أول «تدرّب»، برمزه، وهو النشاط المفتوح —
    const trainTabs = await p.$$eval('#ag-train + .act-item, .acts-group[aria-labelledby="ag-train"] .act-item', x => x.map(e => e.dataset.tab));
    ok(trainTabs[0] === 'bank', id + ' bank first in train group ' + trainTabs);
    ok(await p.$eval('.act-item[data-tab="bank"]', e => e.classList.contains('active') && e.getAttribute('aria-current') === 'page' && !!e.querySelector('svg.tic rect')), id + ' bank item active with icon');
    ok(norm(await p.$eval('main .eyebrow', e => e.textContent)) === 'بنك الأسئلة' && norm(await p.$eval('main h1', e => e.textContent)) === 'كل النظريات', id + ' bank head');
    ok(!(await p.$('.dd[data-dd="bankt"]')) && !!(await p.$('.scopebar .dd[data-dd="scope"]')), id + ' theory comes from scope bar');
    const qOf = async () => { const t = norm(await p.$eval('.bq .qtext', e => e.textContent)); return QS.find(q => txt(q.q) === t); };
    const chipsOk = async (q, m) => { const c = await p.$$eval('.bq .qhead .chip', x => x.map(e => e.textContent.replace(/\s+/g, ' ').trim())); ok(c[0] === thLabel(q) && c[1] === txt(B.categories[q.cat]), id + ' chips ' + m + ' ' + q.id + ' ' + c); };
    // — الجولة —
    ok((await p.$$eval('.bmodes button', x => x.length)) === 3, id + ' three modes');
    ok((await p.$$eval('.rdot', x => x.length)) === RN, id + ' round dots ' + RN);
    let wrongCount = 0;
    for (let i = 0; i < RN; i++) {
      const q = await qOf(); if (!q) { bad.push(id + ' unknown q at ' + i); break; }
      await chipsOk(q, 'round');
      ok(await p.$eval('[data-act="rcheck"]', e => e.disabled), id + ' check disabled before pick');
      const pick = i % 3 === 0 ? (q.correct + 1) % 4 : q.correct;   // خطأ في كل ثالث سؤال
      await p.click(`.bq .opt[data-i="${pick}"]`); await p.click('[data-act="rcheck"]'); await p.waitForTimeout(60);
      const fb = norm(await p.$eval('.bq .fb', e => e.textContent));
      if (pick === q.correct) ok(fb.startsWith('✓ إجابة صحيحة') && fb.includes('التعليل:') && !fb.includes('لماذا ليس'), id + ' correct fb ' + q.id);
      else {
        wrongCount++;
        ok(fb.startsWith('✗ إجابة غير صحيحة') && fb.includes('الإجابة الصحيحة') && fb.includes('لماذا ليس «'), id + ' wrong fb ' + q.id);
        const why = await p.$eval('.bq .why-not', e => e.textContent);
        ok(why.length > norm('لماذا ليس «' + q.options[pick] + '»؟').length + 15, id + ' wrong rationale text present ' + q.id + ' opt ' + pick);
        ok(norm(why).includes(txt(whyNot(q, pick))) && fb.includes(txt(q.options[q.correct])), id + ' wrong rationale matches data ' + q.id + ' opt ' + pick);
        ok((await p.$$eval('.bq .opt .mark', x => x.map(e => e.textContent))).join('|') !== '', id + ' marks shown');
      }
      if (i === 0 && SHOT) await p.screenshot({ path: OUT + id + '_bank_round_wrong_1280.png', fullPage: true });
      if (i < RN - 1) { await p.click('[data-act="rstep"][data-d="1"]'); await p.waitForTimeout(40); }
    }
    ok((await p.$$eval('.rdot.no', x => x.length)) === wrongCount, id + ' wrong dots');
    await p.click('[data-act="rend"]'); await p.waitForTimeout(80);
    const endT = norm(await p.$eval('.round-end h2', e => e.textContent));
    ok(endT === 'أنهيت الجولة: أصبت في ' + AR(RN - wrongCount) + ' من ' + AR(RN), id + ' round end title ' + endT);
    ok((await p.$$eval('.review.r-no', x => x.length)) === wrongCount, id + ' wrong reviews listed');
    if (SHOT) await p.screenshot({ path: OUT + id + '_bank_round_end_1280.png', fullPage: true });
    await p.click('[data-act="rwrong"]'); await p.waitForTimeout(80);
    ok((await p.$$eval('.rdot', x => x.length)) === wrongCount, id + ' retry-wrong round size');
    await p.click('[data-act="rnew"]', { timeout: 300 }).catch(() => {});
    // جولة جديدة بعد الإنهاء: تبدأ بما لم يُجب عنه
    await p.evaluate(id => localStorage.removeItem('mt:' + id + ':bankround'), id); await p.reload(); await p.waitForTimeout(200);
    const a = await p.evaluate(id => JSON.parse(localStorage.getItem('mt:' + id + ':answers')), id);
    ok(Object.keys(a).length === RN && Object.keys(a).every(k => QIDS.has(k)), id + ' answers stored under this book only ' + Object.keys(a).length);
    const firstNew = await qOf(); ok(firstNew && (QS.length <= RN || !a[firstNew.id]), id + ' new round starts with unanswered');
    // — التدرب الحر —
    await p.click('[data-act="bmode"][data-m="free"]'); await p.waitForTimeout(80);
    ok((await p.$$eval('.numgrid .num', x => x.length)) === QS.length, id + ' grid has all questions');
    await p.click(`.numgrid .num:nth-child(${JUMP})`); await p.waitForTimeout(60);
    ok(norm(await p.$eval('.bq .counter', e => e.textContent)) === 'سؤال ' + AR(JUMP) + ' من ' + AR(QS.length), id + ' jump to ' + JUMP);
    let q = await qOf(); ok(q && q.id === QS[JUMP - 1].id, id + ' jumped question is data question ' + JUMP);
    const wp = (q.correct + 2) % 4;
    if (await p.$('[data-act="fretry"]')) { await p.click('[data-act="fretry"]'); await p.waitForTimeout(40); }
    await p.click(`.bq .opt[data-i="${wp}"]`); await p.click('[data-act="fcheck"]'); await p.waitForTimeout(60);
    ok((await p.$eval(`.numgrid .num:nth-child(${JUMP})`, e => e.className)).includes('no'), id + ' grid marks wrong');
    ok(await p.$('[data-act="fretry"]'), id + ' retry button');
    if (SHOT) await p.screenshot({ path: OUT + id + '_bank_free_1280.png', fullPage: true });
    await p.click('[data-act="fretry"]'); await p.waitForTimeout(60);
    ok(!(await p.$('.bq .fb')), id + ' retry hides feedback');
    await p.click(`.bq .opt[data-i="${q.correct}"]`); await p.click('[data-act="fcheck"]'); await p.waitForTimeout(60);
    ok((await p.$eval(`.numgrid .num:nth-child(${JUMP})`, e => e.className)).includes('ok'), id + ' grid marks right after retry');
    // تصفية: أخطأت فيها، ثم نظرية
    await pickDd(p, 'bankst', 'wrong');
    const nWrong = Object.values(await p.evaluate(id => JSON.parse(localStorage.getItem('mt:' + id + ':answers')), id)).filter(x => !x.ok).length;
    ok((await p.$$eval('.numgrid .num', x => x.length)) === nWrong, id + ' wrong filter count ' + nWrong);
    // الإجابة الصحيحة في تصفية الأخطاء لا تُخفي السؤال فورًا
    q = await qOf(); ok(await p.$('[data-act="fretry"]'), id + ' wrong item shows old answer with retry'); await p.click('[data-act="fretry"]'); await p.waitForTimeout(40);
    await p.click(`.bq .opt[data-i="${q.correct}"]`); await p.click('[data-act="fcheck"]'); await p.waitForTimeout(60);
    ok(await p.$('.bq .fb'), id + ' feedback stays in wrong filter');
    await pickDd(p, 'bankst', ''); await pickDd(p, 'scope', SCOPE_T);
    ok(await p.evaluate(() => location.hash) === '#b/' + id + '/' + SCOPE_T + '/bank', id + ' scope bar moves bank to theory ' + SCOPE_T);
    ok((await p.$$eval('.numgrid .num', x => x.length)) === nOf(SCOPE_T), id + ' theory filter ' + SCOPE_T);
    ok(norm(await p.$eval('.bcount strong', e => e.textContent)) === countWord(nOf(SCOPE_T)), id + ' theory count text ' + SCOPE_T);
    ok(await p.$eval('.act-item[data-tab="bank"]', e => e.classList.contains('active')), id + ' bank item active in theory scope');
    // طول الجولة = أصغر العددين: ١٠ وعدد أسئلة الاختيار
    await p.click('[data-act="bmode"][data-m="round"]'); await p.waitForTimeout(80);
    ok((await p.$$eval('.rdot', x => x.length)) === Math.min(10, nOf(SCOPE_T)), id + ' theory round size ' + SCOPE_T);
    await pickDd(p, 'scope', SMALL_T);
    const nS = nOf(SMALL_T), seen = [];
    ok((await p.$$eval('.rdot', x => x.length)) === Math.min(10, nS), id + ' smallest theory round size ' + SMALL_T + ' ' + nS);
    ok(norm(await p.$eval('.bq .counter', e => e.textContent)) === 'سؤال ١ من ' + AR(Math.min(10, nS)), id + ' smallest theory counter');
    for (let i = 0; i < Math.min(10, nS); i++) {
      const x = await qOf(); seen.push(x && x.id);
      if (i < Math.min(10, nS) - 1) { await p.click('[data-act="rstep"][data-d="1"]'); await p.waitForTimeout(40); }
    }
    ok(await p.$('[data-act="rend"]'), id + ' smallest theory round ends at its last question');
    const want = QS.filter(x => x.theory === SMALL_T).map(x => x.id);
    ok(new Set(seen).size === seen.length && seen.every(x => want.includes(x)) && (nS > 10 || seen.length === nS), id + ' smallest theory round covers its questions ' + seen);
    // الفئات من بيانات الكتاب، والتصفية بها
    await pickDd(p, 'scope', 'all');
    const cOpts = await p.$$eval('.dd[data-dd="bankc"] .dd-opt', x => x.map(e => e.dataset.v + '=' + e.querySelector('.dd-l').textContent.replace(/\s+/g, ' ').trim()));
    ok(cOpts.join('|') === ['=كل الفئات'].concat(CATS.map(k => k + '=' + txt(B.categories[k]))).join('|'), id + ' category options ' + cOpts);
    for (const k of [...new Set([CAT_S, CAT_L])]) {
      await pickDd(p, 'bankc', k);
      ok((await p.$$eval('.rdot', x => x.length)) === Math.min(10, catN(k)), id + ' category round size ' + k);
      ok(norm(await p.$eval('.bcount strong', e => e.textContent)) === countWord(catN(k)), id + ' category count text ' + k);
      const cq = await qOf(); ok(cq && cq.cat === k, id + ' category round question in ' + k); if (cq) await chipsOk(cq, 'category');
      await p.click('[data-act="bmode"][data-m="free"]'); await p.waitForTimeout(80);
      ok((await p.$$eval('.numgrid .num', x => x.length)) === catN(k), id + ' category grid ' + k);
      await p.click('[data-act="bmode"][data-m="round"]'); await p.waitForTimeout(80);
    }
    await pickDd(p, 'bankc', '');
    // — المراجعة —
    await p.click('[data-act="bmode"][data-m="review"]'); await p.waitForTimeout(80);
    ok((await p.$$eval('.review', x => x.length)) === QS.length, id + ' review lists all');
    ok((await p.$$eval('.review details.why-more', x => x.length)) === QS.length, id + ' review has other-options details');
    if (SHOT) { await p.evaluate(() => document.querySelectorAll('.review details')[0].open = true); await p.screenshot({ path: OUT + id + '_bank_review_1280.png' }); }
    // — تبويب التدريب داخل نظرية —
    await p.goto(BASE + '#b/' + id + '/' + PRACT_T + '/practice'); await p.waitForTimeout(200);
    ok((await p.$$eval('.numgrid .num', x => x.length)) === nOf(PRACT_T), id + ' practice grid ' + PRACT_T);
    await p.click('.numgrid .num:nth-child(1)'); await p.waitForTimeout(40);
    const t1 = norm(await p.$eval('.qcard .qtext', e => e.textContent)); q = QS.find(x => txt(x.q) === t1);
    ok(q && q.theory === PRACT_T, id + ' practice question from ' + PRACT_T);
    const ans = await p.evaluate(id => JSON.parse(localStorage.getItem('mt:' + id + ':answers') || '{}'), id);
    if (ans[q.id]) { await p.click('[data-act="retry"]'); await p.waitForTimeout(40); }
    const wp2 = q.correct === q.near ? (q.correct + 1) % 4 : [0, 1, 2, 3].find(i => i !== q.correct && i !== q.near);
    await p.click(`.qcard .opt[data-i="${wp2}"]`); await p.click('[data-act="check"]'); await p.waitForTimeout(60);
    const ex = norm(await p.$eval('.qcard .explain', e => e.textContent));
    ok(ex.includes('لماذا ليس «'), id + ' practice tab shows why-not');
    ok(ex.includes(txt(whyNot(q, wp2))), id + ' practice why-not matches data ' + q.id + ' opt ' + wp2);
    if (SHOT) await p.screenshot({ path: OUT + id + '_practice_tab_1280.png', fullPage: true });
    // السجل مشترك بين البنك والتدريب
    const ans2 = await p.evaluate(id => JSON.parse(localStorage.getItem('mt:' + id + ':answers') || '{}'), id);
    ok(ans2[q.id] && ans2[q.id].c === wp2 && !ans2[q.id].ok, id + ' practice answer in shared record');
    SNAP[id] = await p.evaluate(id => localStorage.getItem('mt:' + id + ':answers'), id);
    // — الهاتف —
    const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOT ? 2 : 1 });
    m.on('pageerror', e => errs.push(id + ' 390 ' + e.message));
    await m.goto(BASE + '#b/' + id + '/all/bank'); await m.waitForTimeout(300);
    await m.evaluate(id => { localStorage.removeItem('mt:' + id + ':bankround'); }, id); await m.reload(); await m.waitForTimeout(300);
    const t2 = norm(await m.$eval('.bq .qtext', e => e.textContent)); q = QS.find(x => txt(x.q) === t2);
    ok(!!q, id + ' 390 round question from book');
    ok((await m.$$eval('.rdot', x => x.length)) === RN, id + ' 390 round dots ' + RN);
    await m.click(`.bq .opt[data-i="${(q.correct + 1) % 4}"]`); await m.click('[data-act="rcheck"]'); await m.waitForTimeout(80);
    ok(!(await m.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), id + ' 390 mobile round no overflow');
    if (SHOT) await m.screenshot({ path: OUT + id + '_bank_round_390.png', fullPage: true });
    await m.click('[data-act="bmode"][data-m="free"]'); await m.waitForTimeout(80);
    ok(!(await m.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), id + ' 390 mobile free no overflow');
    if (SHOT) await m.screenshot({ path: OUT + id + '_bank_free_390.png', fullPage: true });
    await m.evaluate(() => localStorage.clear()); await m.close();
  }
  // — سجل كل كتاب لم يتغير بالعمل في الكتاب الذي بعده —
  cur = 'xbook';
  for (const id of BOOKS) ok(await p.evaluate(id => localStorage.getItem('mt:' + id + ':answers'), id) === SNAP[id], id + ' answers unchanged by work in other book');
  // — بين الكتابين في جلسة واحدة (تنقّل بلا إعادة تحميل) —
  // في الكتابين أسئلة بمعرّفات واحدة (info-processing-q01…): إجابة أحدهما أو اختيار بديل فيه لا يظهر في الآخر، وتصفية الفئة لا تبقى على فئة لا توجد فيه
  for (const [A, Z] of [[BOOKS[0], BOOKS[1]], [BOOKS[1], BOOKS[0]]]) {
    const tag = A + '>' + Z; cur = tag;
    const QA = DATA[A].questions, QZ = DATA[Z].questions, sid = QA.map(x => x.id).find(x => QZ.some(y => y.id === x));
    const at = async h => { await p.goto(BASE + h); await p.waitForTimeout(300); };
    await at('#b/' + A + '/all/bank'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
    if (sid) {
      const qa = QA.find(x => x.id === sid), qz = QZ.find(x => x.id === sid);
      const ia = QA.filter(x => x.theory === qa.theory).indexOf(qa) + 1, iz = QZ.filter(x => x.theory === qz.theory).indexOf(qz) + 1;
      // اختيار بديل دون تحقق في الكتاب الأول، ثم السؤال ذو المعرّف نفسه في الثاني
      await at('#b/' + A + '/' + qa.theory + '/bank'); await p.click('[data-act="bmode"][data-m="free"]'); await p.waitForTimeout(80);
      await p.click(`.numgrid .num:nth-child(${ia})`); await p.waitForTimeout(60);
      ok(norm(await p.$eval('.bq .qtext', e => e.textContent)) === txt(qa.q), tag + ' shared-id question in ' + A + ' ' + sid);
      await p.click('.bq .opt[data-i="2"]'); await p.waitForTimeout(60);
      await at('#b/' + Z + '/' + qz.theory + '/bank'); await p.click('[data-act="bmode"][data-m="free"]'); await p.waitForTimeout(80);
      await p.click(`.numgrid .num:nth-child(${iz})`); await p.waitForTimeout(60);
      ok(norm(await p.$eval('.bq .qtext', e => e.textContent)) === txt(qz.q), tag + ' shared-id question in ' + Z + ' ' + sid);
      const sel = await p.$$eval('.bq .opt.sel', x => x.map(e => e.dataset.i));
      ok(!sel.length && await p.$eval('[data-act="fcheck"]', e => e.disabled), Z + ' 1280 #b/' + Z + '/' + qz.theory + '/bank free: ' + sid + ' shows option ' + sel + ' preselected (picked unchecked in ' + A + '); expected no selection');
      // إجابة في تبويب التدريب في الكتاب الأول، ثم الكتاب الثاني
      await at('#b/' + A + '/' + qa.theory + '/practice'); await p.click(`.numgrid .num:nth-child(${ia})`); await p.waitForTimeout(40);
      await p.click(`.qcard .opt[data-i="${(qa.correct + 1) % 4}"]`); await p.click('[data-act="check"]'); await p.waitForTimeout(60);
      ok(await p.evaluate(([A, sid]) => !!(JSON.parse(localStorage.getItem('mt:' + A + ':answers') || '{}')[sid]), [A, sid]), tag + ' answer stored in ' + A);
      await at('#b/' + Z + '/' + qz.theory + '/practice'); await p.click(`.numgrid .num:nth-child(${iz})`); await p.waitForTimeout(40);
      ok(norm(await p.$eval('.qcard .qtext', e => e.textContent)) === txt(qz.q), tag + ' practice shared-id question in ' + Z);
      ok(!(await p.$('.qcard .explain')) && !(await p.$('[data-act="retry"]')) && !(await p.$eval(`.numgrid .num:nth-child(${iz})`, e => /\b(ok|no)\b/.test(e.className))), tag + ' answer in ' + A + ' not shown in ' + Z + ' ' + sid);
      ok(await p.evaluate(([Z, sid]) => !(JSON.parse(localStorage.getItem('mt:' + Z + ':answers') || '{}')[sid]), [Z, sid]), tag + ' answer not stored in ' + Z);
    }
    // تصفية بفئة لا توجد في الكتاب الثاني، ثم فتح بنكه
    const onlyA = Object.keys(DATA[A].categories).find(k => !(k in DATA[Z].categories));
    if (onlyA) {
      await at('#b/' + A + '/all/bank'); await pickDd(p, 'bankc', onlyA);
      await at('#b/' + Z + '/all/bank');
      const cv = norm(await p.$eval('.dd[data-dd="bankc"] .dd-btn', e => e.textContent));
      ok(!!(await p.$('.dd[data-dd="bankc"] .dd-opt.on')) && !(await p.$('.empty-box')), Z + ' 1280 #b/' + Z + '/all/bank: category filter «' + onlyA + '» from ' + A + ' carried over (button «' + cv + '», empty pool); expected all ' + QZ.length + ' questions');
    }
    await p.reload(); await p.waitForTimeout(200);
  }
  await p.evaluate(() => localStorage.clear());
  console.log('bad', bad); console.log('errors', errs);
  await b.close();
})();
