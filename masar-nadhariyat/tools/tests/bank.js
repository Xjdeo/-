// اختبار بنك الأسئلة (نشاط في قائمة الأنشطة): الجولات، والتدرب الحر، والمراجعة، والتصفية، والتعليلات
const { chromium } = require('playwright');
async function pickDd(p, key, v) { await p.click(`.dd[data-dd="${key}"] .dd-btn`); await p.click(`.dd[data-dd="${key}"] .dd-opt[data-v="${v}"]`); await p.waitForTimeout(420); }
const SHOT = process.argv[2] || '';
const OUT = (process.env.OUT || require('os').tmpdir() + '/');
const QS = (() => { const s = require('fs').readFileSync(require('path').join(__dirname, '../../books/nomow/data/book.js'), 'utf8'); const w = { MT: { books: {} } }; new Function('window', 'MT', s)(w, w.MT); return w.MT.books.nomow.questions; })();
const QID = Object.fromEntries(QS.map(q => [q.id, q]));
const norm = s => s.replace(/\s+/g, ' ').trim();
(async () => {
  const b = await chromium.launch(); const errs = [], bad = [];
  const ok = (c, m) => { if (!c) bad.push(m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://localhost:8090/') + '#b/nomow/bank'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => location.hash) === '#b/nomow/all/bank', 'old route redirects to all/bank');
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  // — مكانه في قائمة الأنشطة: أول «تدرّب»، برمزه، وهو النشاط المفتوح —
  const trainTabs = await p.$$eval('#ag-train + .act-item, .acts-group[aria-labelledby="ag-train"] .act-item', x => x.map(e => e.dataset.tab));
  ok(trainTabs[0] === 'bank', 'bank first in train group ' + trainTabs);
  ok(await p.$eval('.act-item[data-tab="bank"]', e => e.classList.contains('active') && e.getAttribute('aria-current') === 'page' && !!e.querySelector('svg.tic rect')), 'bank item active with icon');
  ok(norm(await p.$eval('main .eyebrow', e => e.textContent)) === 'بنك الأسئلة' && norm(await p.$eval('main h1', e => e.textContent)) === 'كل النظريات', 'bank head');
  ok(!(await p.$('.dd[data-dd="bankt"]')) && !!(await p.$('.scopebar .dd[data-dd="scope"]')), 'theory comes from scope bar');
  const qOf = async () => { const t = norm(await p.$eval('.bq .qtext', e => e.textContent)); return QS.find(q => norm(q.q.replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d])) === t); };
  // — الجولة —
  ok((await p.$$eval('.bmodes button', x => x.length)) === 3, 'three modes');
  ok((await p.$$eval('.rdot', x => x.length)) === 10, 'ten dots');
  let wrongCount = 0;
  for (let i = 0; i < 10; i++) {
    const q = await qOf(); if (!q) { bad.push('unknown q at ' + i); break; }
    ok(await p.$eval('[data-act="rcheck"]', e => e.disabled), 'check disabled before pick');
    const pick = i % 3 === 0 ? (q.correct + 1) % 4 : q.correct;   // خطأ في كل ثالث سؤال
    await p.click(`.bq .opt[data-i="${pick}"]`); await p.click('[data-act="rcheck"]'); await p.waitForTimeout(60);
    const fb = norm(await p.$eval('.bq .fb', e => e.textContent));
    if (pick === q.correct) ok(fb.startsWith('✓ إجابة صحيحة') && fb.includes('التعليل:') && !fb.includes('لماذا ليس'), 'correct fb ' + q.id);
    else {
      wrongCount++;
      ok(fb.startsWith('✗ إجابة غير صحيحة') && fb.includes('الإجابة الصحيحة') && fb.includes('لماذا ليس «'), 'wrong fb ' + q.id);
      const why = await p.$eval('.bq .why-not', e => e.textContent);
      ok(why.length > norm('لماذا ليس «' + q.options[pick] + '»؟').length + 15, 'wrong rationale text present ' + q.id + ' opt ' + pick);
      ok((await p.$$eval('.bq .opt .mark', x => x.map(e => e.textContent))).join('|') !== '', 'marks shown');
    }
    if (i === 0 && SHOT) await p.screenshot({ path: OUT + 'bank_round_wrong_1280.png', fullPage: true });
    if (i < 9) { await p.click('[data-act="rstep"][data-d="1"]'); await p.waitForTimeout(40); }
  }
  ok((await p.$$eval('.rdot.no', x => x.length)) === wrongCount, 'wrong dots');
  await p.click('[data-act="rend"]'); await p.waitForTimeout(80);
  const endT = norm(await p.$eval('.round-end h2', e => e.textContent));
  ok(endT === 'أنهيت الجولة: أصبت في ' + (10 - wrongCount).toString().replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) + ' من ١٠', 'round end title ' + endT);
  ok((await p.$$eval('.review.r-no', x => x.length)) === wrongCount, 'wrong reviews listed');
  if (SHOT) await p.screenshot({ path: OUT + 'bank_round_end_1280.png', fullPage: true });
  await p.click('[data-act="rwrong"]'); await p.waitForTimeout(80);
  ok((await p.$$eval('.rdot', x => x.length)) === wrongCount, 'retry-wrong round size');
  await p.click('[data-act="rnew"]').catch(() => {});
  // جولة جديدة بعد الإنهاء: تبدأ بما لم يُجب عنه
  await p.evaluate(() => localStorage.removeItem('mt:nomow:bankround')); await p.reload(); await p.waitForTimeout(200);
  const a = await p.evaluate(() => JSON.parse(localStorage.getItem('mt:nomow:answers')));
  const firstNew = await qOf(); ok(firstNew && !a[firstNew.id], 'new round starts with unanswered');
  // — التدرب الحر —
  await p.click('[data-act="bmode"][data-m="free"]'); await p.waitForTimeout(80);
  ok((await p.$$eval('.numgrid .num', x => x.length)) === QS.length, 'grid has all questions');
  await p.click('.numgrid .num:nth-child(20)'); await p.waitForTimeout(60);
  ok(norm(await p.$eval('.bq .counter', e => e.textContent)) === 'سؤال ٢٠ من ' + String(QS.length).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]), 'jump to 20');
  let q = await qOf(); const wp = (q.correct + 2) % 4;
  if (await p.$('[data-act="fretry"]')) { await p.click('[data-act="fretry"]'); await p.waitForTimeout(40); }
  await p.click(`.bq .opt[data-i="${wp}"]`); await p.click('[data-act="fcheck"]'); await p.waitForTimeout(60);
  ok((await p.$eval('.numgrid .num:nth-child(20)', e => e.className)).includes('no'), 'grid marks wrong');
  ok(await p.$('[data-act="fretry"]'), 'retry button');
  if (SHOT) await p.screenshot({ path: OUT + 'bank_free_1280.png', fullPage: true });
  await p.click('[data-act="fretry"]'); await p.waitForTimeout(60);
  ok(!(await p.$('.bq .fb')), 'retry hides feedback');
  await p.click(`.bq .opt[data-i="${q.correct}"]`); await p.click('[data-act="fcheck"]'); await p.waitForTimeout(60);
  ok((await p.$eval('.numgrid .num:nth-child(20)', e => e.className)).includes('ok'), 'grid marks right after retry');
  // تصفية: أخطأت فيها، ثم نظرية
  await pickDd(p, 'bankst', 'wrong');
  const nWrong = Object.values(await p.evaluate(() => JSON.parse(localStorage.getItem('mt:nomow:answers')))).filter(x => !x.ok).length;
  ok((await p.$$eval('.numgrid .num', x => x.length)) === nWrong, 'wrong filter count ' + nWrong);
  // الإجابة الصحيحة في تصفية الأخطاء لا تُخفي السؤال فورًا
  q = await qOf(); ok(await p.$('[data-act="fretry"]'), 'wrong item shows old answer with retry'); await p.click('[data-act="fretry"]'); await p.waitForTimeout(40);
  await p.click(`.bq .opt[data-i="${q.correct}"]`); await p.click('[data-act="fcheck"]'); await p.waitForTimeout(60);
  ok(await p.$('.bq .fb'), 'feedback stays in wrong filter');
  await pickDd(p, 'bankst', ''); await pickDd(p, 'scope', 'attachment');
  ok(await p.evaluate(() => location.hash) === '#b/nomow/attachment/bank', 'scope bar moves bank to theory');
  ok((await p.$$eval('.numgrid .num', x => x.length)) === QS.filter(x => x.theory === 'attachment').length, 'theory filter');
  ok(await p.$eval('.act-item[data-tab="bank"]', e => e.classList.contains('active')), 'bank item active in theory scope');
  // — المراجعة —
  await pickDd(p, 'scope', 'all'); await p.click('[data-act="bmode"][data-m="review"]'); await p.waitForTimeout(80);
  ok((await p.$$eval('.review', x => x.length)) === QS.length, 'review lists all');
  ok((await p.$$eval('.review details.why-more', x => x.length)) === QS.length, 'review has other-options details');
  if (SHOT) { await p.evaluate(() => document.querySelectorAll('.review details')[0].open = true); await p.screenshot({ path: OUT + 'bank_review_1280.png' }); }
  // — تبويب التدريب داخل نظرية —
  await p.goto((process.env.BASE || 'http://localhost:8090/') + '#b/nomow/cognitive/practice'); await p.waitForTimeout(200);
  await p.click('.numgrid .num:nth-child(1)'); await p.waitForTimeout(40);
  const t1 = norm(await p.$eval('.qcard .qtext', e => e.textContent)); q = QS.find(x => norm(x.q.replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d])) === t1);
  const ans = await p.evaluate(() => JSON.parse(localStorage.getItem('mt:nomow:answers') || '{}'));
  if (ans[q.id]) { await p.click('[data-act="retry"]'); await p.waitForTimeout(40); }
  const wp2 = q.correct === q.near ? (q.correct + 1) % 4 : [0, 1, 2, 3].find(i => i !== q.correct && i !== q.near);
  await p.click(`.qcard .opt[data-i="${wp2}"]`); await p.click('[data-act="check"]'); await p.waitForTimeout(60);
  ok(norm(await p.$eval('.qcard .explain', e => e.textContent)).includes('لماذا ليس «'), 'practice tab shows why-not');
  if (SHOT) await p.screenshot({ path: OUT + 'practice_tab_1280.png', fullPage: true });
  // — الهاتف —
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOT ? 2 : 1 });
  m.on('pageerror', e => errs.push(e.message));
  await m.goto((process.env.BASE || 'http://localhost:8090/') + '#b/nomow/all/bank'); await m.waitForTimeout(300);
  await m.evaluate(() => { localStorage.removeItem('mt:nomow:bankround'); }); await m.reload(); await m.waitForTimeout(300);
  const t2 = norm(await m.$eval('.bq .qtext', e => e.textContent)); q = QS.find(x => norm(x.q.replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d])) === t2);
  await m.click(`.bq .opt[data-i="${(q.correct + 1) % 4}"]`); await m.click('[data-act="rcheck"]'); await m.waitForTimeout(80);
  ok(!(await m.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), 'mobile round no overflow');
  if (SHOT) await m.screenshot({ path: OUT + 'bank_round_390.png', fullPage: true });
  await m.click('[data-act="bmode"][data-m="free"]'); await m.waitForTimeout(80);
  ok(!(await m.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), 'mobile free no overflow');
  if (SHOT) await m.screenshot({ path: OUT + 'bank_free_390.png', fullPage: true });
  await m.evaluate(() => localStorage.clear()); await p.evaluate(() => localStorage.clear());
  console.log('bad', bad); console.log('errors', errs);
  await b.close();
})();
