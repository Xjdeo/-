// لقطات كاملة لأنشطة كتاب واحد للعرض على المالك قبل النشر (الحاسوب ١٢٨٠ ثم الهاتف ٣٩٠، بدقة مضاعفة).
// الاستعمال (من جذر masar-nadhariyat، والخادم على 8090):  OUT=<مجلد>/ node tools/tests/shots.js [book]   (الافتراضي dhakaa)
// تُسمّى اللقطات بالكتاب والترتيب والمقاس: <book>_NN_<name>_<width>.png، ويطبع الملف bad وerrors كبقية الاختبارات.
const { chromium } = require('playwright');
const base = (process.env.BASE || 'http://localhost:8090/'), OUT = (process.env.OUT || require('os').tmpdir() + '/');
const book = process.argv[2] || 'dhakaa';
(async () => {
  const b = await chromium.launch(); const bad = [], errors = [];
  const ck = (c, m) => { if (!c) bad.push(m); };
  for (const w of [1280, 390]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    await p.emulateMedia({ reducedMotion: 'reduce' });
    p.on('pageerror', e => errors.push(w + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(w + ' ' + m.text()); });
    let n = 0;
    const shot = async name => { n++; await p.mouse.move(1, 899); await p.waitForTimeout(150); await p.screenshot({ path: OUT + `${book}_${String(n).padStart(2, '0')}_${name}_${w}.png` }); };
    const at = async (hash, ms = 450) => { await p.goto(base + hash); await p.waitForTimeout(ms); };
    const scrollTo = async sel => { await p.evaluate(s => { const e = document.querySelector(s); if (e) window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 90); }, sel); await p.waitForTimeout(150); };
    await at('#b/' + book);
    const B = await p.evaluate(id => { const b = MT.books[id]; return { ids: b.theories.map(t => t.id), stages: b.theories.filter(t => t.stages && t.stages.items && t.stages.items.length).map(t => t.id), wide: (b.cases.slice().sort((x, y) => y.options.length - x.options.length)[0] || {}).theory, match: (b.exercises.filter(x => x.type === 'match')[0] || {}).theory }; }, book);
    const T = B.ids;

    await at('#library'); await shot('library');
    await at('#b/' + book); await shot('book');
    // البطاقة: نظرية بمراحل، والخريطة بعقدة مفتوحة
    const cardT = B.stages[0] || T[0];
    await at(`#b/${book}/${cardT}/card`); await shot('card');
    await scrollTo('.card-sec:nth-of-type(3)'); await shot('card_more');
    await at(`#b/${book}/${T[3] || T[0]}/map`); await p.click('.node'); await p.waitForTimeout(150); await shot('map');
    await at(`#b/${book}/all/map`); await p.click('[data-act="foldall"]'); await p.waitForTimeout(200); await shot('map_all');
    // السلّم لكل نظرية لها سلّم، ثم تمرين ترتيبه
    for (const t of B.stages) { await at(`#b/${book}/${t}/stages`); await shot('stages_' + t); }
    if (B.stages[0]) { await at(`#b/${book}/${B.stages[0]}/stages`); await (await p.$$('[data-act="stmode"]'))[1].click(); await p.waitForTimeout(150); await shot('stages_order'); }
    // الأعلام و«من أنا؟» والجدول الجامع
    await at(`#b/${book}/all/figures`); await shot('figures');
    await p.click('[data-act="fmode"][data-m="who"]'); await p.waitForTimeout(150); await p.click('[data-act="whomore"]').catch(() => {}); await p.waitForTimeout(100); await shot('who');
    await at(`#b/${book}/all/table`); await shot('table');
    await scrollTo('.sum-table tbody tr:nth-child(8)'); await shot('table_more');
    // بنك الأسئلة: جولة بعد إجابة خاطئة، ثم المراجعة بالإجابات
    await at(`#b/${book}/all/bank`);
    const wrong = await p.evaluate(id => { const q = MT.books[id].questions.filter(x => x.id === document.querySelector('[data-act="bpick"]').getAttribute('data-q'))[0]; return (q.correct + 1) % q.options.length; }, book);
    await (await p.$$('[data-act="bpick"]'))[wrong].click(); await p.waitForTimeout(100); await p.click('[data-act="rcheck"]'); await p.waitForTimeout(200);
    await shot('bank_round'); await scrollTo('.explain'); await shot('bank_feedback');
    await p.click('[data-act="bmode"][data-m="review"]'); await p.waitForTimeout(200); await shot('bank_review');
    // المواقف (الموقف الأكثر بدائل)، والتدريب بأقسامه، و«أي نظرية؟»
    await at(`#b/${book}/${B.wide}/cases`); await shot('cases');
    await (await p.$$('.qcard .opt'))[0].click(); await p.waitForTimeout(100); await p.click('[data-act="check"]'); await p.waitForTimeout(200); await scrollTo('.explain'); await shot('cases_answer');
    await at(`#b/${book}/all/practice`); await shot('practice_mcq');
    await at(`#b/${book}/${B.match}/practice`); await p.click('[data-act="pmode"][data-m="match"]'); await p.waitForTimeout(150); await shot('practice_match');
    await at(`#b/${book}/all/which`); await shot('which');
    await (await p.$$('.which .opt'))[0].click(); await p.waitForTimeout(150); await shot('which_answer');
    // قائمة الأنشطة مفتوحة على الهاتف، وعن الموقع
    if (w === 390) { await at(`#b/${book}/${T[0]}/card`); await p.click('.acts-toggle'); await p.waitForTimeout(200); await shot('acts_open'); }
    await at('#about'); await shot('about');
    ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), w + ' overflow about');
    await p.close();
  }
  await b.close();
  console.log('bad', JSON.stringify(bad)); console.log('errors', JSON.stringify(errors));
})();
