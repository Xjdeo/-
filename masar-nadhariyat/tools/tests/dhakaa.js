// اختبار الكتاب الثاني «نظريات الذكاء» (dhakaa) وما أُضيف له من كود: المكتبة و«ترد أيضًا في»، والمدخل، وأشكال الخريطة،
// وتمرين «صنّف»، وجدول الأعلام بلا تواريخ، وتعميم النصوص (لا «المذكرة» ولا «الإحدى عشرة» في الكتاب الثاني)، وثبات نصوص الكتاب الأول.
// الاستعمال (من جذر masar-nadhariyat، والخادم على 8090):  node tools/tests/dhakaa.js [shots]
const { chromium } = require('playwright');
const base = (process.env.BASE || 'http://localhost:8090/'), OUT = (process.env.OUT || require('os').tmpdir() + '/');
const shots = process.argv[2] === 'shots';
const AR = s => String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
(async () => {
  const b = await chromium.launch(); const bad = [], errors = [];
  const ck = (c, m) => { if (!c) bad.push(m); };
  for (const w of [1280, 390]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: shots ? 2 : 1 });
    await p.emulateMedia({ reducedMotion: 'reduce' });   // القوائم المنسدلة تُطبَّق فورًا بلا حركة
    p.on('pageerror', e => errors.push(w + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(w + ' ' + m.text()); });
    const shot = async name => { if (shots) { await p.mouse.move(1, 899); await p.waitForTimeout(120); await p.screenshot({ path: OUT + `dh_${name}_${w}.png` }); } };
    const at = async (hash, ms = 350) => { await p.goto(base + hash); await p.waitForTimeout(ms); };
    const noOverflow = async tag => ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), w + ' overflow ' + tag);

    // ١. المكتبة: كتابان على رفّين
    await at('#library');
    const cards = await p.$$eval('.bookcard h3', a => a.map(x => x.textContent));
    ck(cards.length === 2 && cards.includes('نظريات الذكاء'), w + ' library cards ' + cards);
    const shelves = await p.$$eval('.shelf-title', a => a.map(x => x.textContent));
    ck(shelves.join('|') === 'نظريات النمو|نظريات الذكاء', w + ' shelves ' + shelves);
    ck((await p.textContent('main')).includes('علم النفس العام للدكتور معاوية أبو غزال، الفصل الخامس'), w + ' library source');
    await shot('library');

    // ٢. صفحة الكتاب والمدخل
    await at('#b/dhakaa');
    ck((await p.$$('.theory-list > li')).length === 10, w + ' theory list');
    const pre = await p.$('details.preface');
    ck(!!pre && !(await pre.evaluate(d => d.open)), w + ' preface closed');
    const sum = await p.textContent('details.preface > summary');
    ck(sum.includes('مدخل: ما الذكاء؟') && sum.includes('ص ١٥٥⁠–⁠١٥٧ و١٨٤⁠–⁠١٨٦'), w + ' preface summary ' + sum);
    ck((await p.textContent('.foot-note')).includes('من نص الكتاب وحده'), w + ' foot note');
    const pBox = await p.evaluate(() => { const d = document.querySelector('details.preface'), l = document.querySelector('.sectionhead'); return d.getBoundingClientRect().bottom <= l.getBoundingClientRect().top; });
    ck(pBox, w + ' preface above theory list');
    await shot('book');
    await p.click('details.preface > summary'); await p.waitForTimeout(150);
    ck(await pre.evaluate(d => d.open), w + ' preface opens');
    const secs = await p.$$eval('.pre-sec h3', a => a.map(x => x.textContent));
    ck(secs.join('|') === 'تعريف الذكاء وغموضه|خصائص السلوك الذكي|طبيعة الذكاء|الذكاء الانفعالي', w + ' preface sections ' + secs);
    ck((await p.$$('.pre-items li')).length === 24, w + ' preface items');
    ck((await p.$$('.pre-items .sourcebtn')).length >= 24, w + ' preface page buttons');
    await shot('preface');
    await p.click('.pre-items .sourcebtn'); await p.waitForTimeout(400);
    ck(await p.evaluate(() => document.getElementById('pageDlg').open), w + ' preface page dialog');
    ck((await p.textContent('#pageTitle')) === 'الكتاب، ص ١٥٥', w + ' dialog title ' + await p.textContent('#pageTitle'));
    ck((await p.getAttribute('#pageDlg', 'aria-label')) === 'صفحة من الكتاب', w + ' dialog label');
    ck(await p.evaluate(() => { const i = document.getElementById('pageImg'); return i.complete && i.naturalWidth > 0; }), w + ' page image');
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    await noOverflow('book');

    // ٣. لا نص خاص بالكتاب الأول، ولا «undefined»، في كل مسارات الكتاب الثاني
    const scopes = ['all', 'spearman', 'thorndike', 'thurstone', 'guilford', 'cattell', 'sternberg', 'gardner', 'info-processing', 'mayer-salovey', 'goleman'];
    const FORBID = ['المذكرة', 'مذكرة', 'الإحدى عشرة', 'التطبيق التربوي', 'التطبيقات التربوية', 'undefined', 'NaN', 'حواشي الفصل'];
    for (const sc of scopes) {
      await at('#b/dhakaa/' + sc + '/card', 250);
      const tabs = await p.$$eval('.act-item', a => a.map(x => x.getAttribute('data-tab')));
      for (const tab of tabs) {
        await at('#b/dhakaa/' + sc + '/' + tab, 200);
        // التدريب: كل أقسامه، والسلّم: كل تمارينه
        const segs = tab === 'practice' ? await p.$$eval('[data-act="pmode"]', a => a.map(x => x.getAttribute('data-m'))) : tab === 'stages' ? await p.$$eval('[data-act="stmode"]', a => a.map((x, i) => i)) : [null];
        for (const s of segs) {
          if (s !== null && tab === 'practice') { await p.click(`[data-act="pmode"][data-m="${s}"]`); await p.waitForTimeout(80); }
          if (s !== null && tab === 'stages') { await (await p.$$('[data-act="stmode"]'))[s].click(); await p.waitForTimeout(80); }
          const txt = await p.evaluate(() => document.getElementById('main').innerText + '\n' + document.getElementById('side').innerText + '\n' + document.title);
          FORBID.forEach(f => ck(!txt.includes(f), `${w} ${sc}/${tab}${s !== null ? '/' + s : ''} has «${f}»`));
        }
        if (w === 390 || sc === 'all') await noOverflow(sc + '/' + tab);
      }
    }

    // ٤. الشريط الجانبي بلا خانة ترتيب فارغة
    await at('#b/dhakaa/spearman/card');
    ck(!(await p.$('.ctx-name')) && !!(await p.$('.ctx.no-ord')), w + ' ctx without ordinal');

    // ٥. البطاقة: «الرائدان» للمدخل المزدوج، وعنوان قسم التطبيقات من meta.appsTitle
    await at('#b/dhakaa/mayer-salovey/card');
    let hs = await p.$$eval('.sec-h', a => a.map(x => x.textContent.trim()));
    ck(hs.includes('الرائدان') && hs.includes('الأهمية والتدريب'), w + ' mayer card heads ' + hs);
    await p.evaluate(() => { const s = [...document.querySelectorAll('.sec-h')].filter(x => x.textContent.includes('الأهمية'))[0]; window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 90); });
    await shot('apps');
    await at('#b/dhakaa/goleman/card');
    hs = await p.$$eval('.sec-h', a => a.map(x => x.textContent.trim()));
    ck(hs.includes('الرائد') && hs.includes('الأهمية والتدريب'), w + ' goleman card heads ' + hs);
    await at('#b/dhakaa/spearman/card');
    hs = await p.$$eval('.sec-h', a => a.map(x => x.textContent.trim()));
    ck(!hs.some(x => x.includes('الأهمية')), w + ' spearman has no apps');

    // ٦. الخريطة: الشكلان تحت موضوعيهما، محمّلان، بعنوانيهما وزري صفحتيهما وملاحظتيهما
    await at('#b/dhakaa/info-processing/map');
    const figs = await p.$$eval('.map-topic', ts => ts.map((t, i) => [...t.querySelectorAll('.map-fig')].map(f => ({ i, cap: f.querySelector('.fig-cap').textContent, pg: f.querySelector('.sourcebtn').textContent, note: (f.querySelector('.fig-note') || {}).textContent || '' }))).flat());
    ck(figs.length === 2, w + ' figs count ' + figs.length);
    ck(figs[0] && figs[0].i === 0 && figs[0].cap.includes('الشكل رقم (٥-١)') && figs[0].pg === 'ص ١٦٩' && figs[0].note, w + ' fig 5-1 ' + JSON.stringify(figs[0]));
    ck(figs[1] && figs[1].i === 1 && figs[1].cap.includes('مشكلات التحويل المكانية') && figs[1].pg === 'ص ١٧١' && figs[1].note.includes('باهت'), w + ' fig 5-2 ' + JSON.stringify(figs[1]));
    for (const k of [0, 1]) {
      const img = (await p.$$('.map-fig img'))[k];
      await img.scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
      ck(await img.evaluate(i => i.complete && i.naturalWidth > 0 && i.getBoundingClientRect().width <= i.closest('.map-fig').getBoundingClientRect().width), w + ' fig img ' + k);
      if (k === 0) { await p.evaluate(() => window.scrollBy(0, -60)); await shot('fig1'); }
      if (k === 1) await shot('fig2');
    }
    await p.click('.map-fig .sourcebtn'); await p.waitForTimeout(300);
    ck((await p.textContent('#pageTitle')) === 'الكتاب، ص ١٦٩', w + ' fig page dialog');
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    await noOverflow('map figs');

    // ٧. «صنّف»: الفئات بترتيبها، والعناصر مخلوطة، والحل الصحيح كامل، والخطأ يظهر صوابه، وإعادة المحاولة تخلط من جديد
    const ex = await p.evaluate(() => MT.books.dhakaa.exercises.filter(x => x.id === 'guilford-k1')[0]);
    await at('#b/dhakaa/guilford/practice');
    const segL = await p.$$eval('[data-act="pmode"]', a => a.map(x => x.textContent));
    ck(segL.length === 3 && segL[2].startsWith('تصنيف'), w + ' practice segs ' + segL);
    await p.click('[data-act="pmode"][data-m="classify"]'); await p.waitForTimeout(150);
    const drill = '[data-drill="guilford-k1"]';
    ck((await p.$$(drill + ' .mrow')).length === ex.items.length, w + ' classify rows');
    const order1 = await p.$$eval(drill + ' .mrow .dd', a => a.map(x => +x.getAttribute('data-i')));
    ck(order1.join() !== order1.slice().sort((a, b) => a - b).join(), w + ' classify rows shuffled');
    ck(await p.isDisabled(drill + ' [data-act="dcheck"]'), w + ' check disabled before all picked');
    await shot('classify');
    await p.click(drill + ' .mrow .dd-btn'); await p.waitForTimeout(120);
    const opts = await p.$$eval(drill + ' .dd.open .dd-opt', a => a.map(x => x.querySelector('.dd-n').textContent + ':' + x.getAttribute('data-v')));
    ck(opts.join('|') === ex.categories.map((c, i) => AR(i + 1) + ':' + c).join('|'), w + ' classify options in order ' + opts);
    await p.keyboard.press('Escape'); await p.waitForTimeout(80);
    const pickAll = async wrongAt => {
      const rows = await p.$$eval(drill + ' .mrow .dd', a => a.map(x => +x.getAttribute('data-i')));
      for (let r = 0; r < rows.length; r++) {
        const i = rows[r], right = ex.items[i][1];
        const v = r === wrongAt ? ex.categories.filter(c => c !== right)[0] : right;
        await p.click(`${drill} .dd[data-i="${i}"] .dd-btn`); await p.waitForTimeout(40);
        await p.click(`${drill} .dd[data-i="${i}"] .dd-opt[data-v="${v}"]`); await p.waitForTimeout(60);
      }
    };
    await pickAll(-1);
    ck(!(await p.isDisabled(drill + ' [data-act="dcheck"]')), w + ' check enabled after all picked');
    await p.click(drill + ' [data-act="dcheck"]'); await p.waitForTimeout(150);
    ck((await p.$$(drill + ' .mrow.right')).length === ex.items.length, w + ' classify all right');
    ck((await p.textContent(drill + ' .verdict')).includes(AR(ex.items.length) + ' من ' + AR(ex.items.length)), w + ' classify verdict full');
    ck((await p.$$eval('[data-act="pmode"][data-m="classify"]', a => a[0].textContent)).includes('١/١'), w + ' classify seg count');
    ck(await p.evaluate(() => !!JSON.parse(localStorage.getItem('mt:dhakaa:drills') || '{}')['guilford-k1']), w + ' classify recorded');
    await p.click(drill + ' [data-act="dreset"]'); await p.waitForTimeout(150);
    ck((await p.$$(drill + ' .mrow.right, ' + drill + ' .mrow.wrong')).length === 0 && (await p.$$(drill + ' .dd-ph')).length === ex.items.length, w + ' classify reset');
    await pickAll(2);
    await p.click(drill + ' [data-act="dcheck"]'); await p.waitForTimeout(150);
    ck((await p.$$(drill + ' .mrow.wrong')).length === 1 && (await p.textContent(drill + ' .mrow.wrong .fix')).startsWith('الصواب: '), w + ' classify one wrong');
    ck((await p.textContent(drill + ' .verdict')).includes(AR(ex.items.length - 1) + ' من '), w + ' classify verdict');
    await p.evaluate(() => { const r = document.querySelector('.mrow.wrong'); window.scrollTo(0, r.getBoundingClientRect().top + scrollY - 260); });
    await shot('classify_checked');
    await noOverflow('classify');
    // في نطاق «كل النظريات» تظهر تمارين التصنيف كلها
    await at('#b/dhakaa/all/practice');
    await p.click('[data-act="pmode"][data-m="classify"]'); await p.waitForTimeout(150);
    ck((await p.$$('.drill .clsf')).length === 12, w + ' all-scope classify drills');

    // ٨. جدول الأعلام بلا تواريخ، و«من أنا؟» ببدائل من الأعلام كلهم
    await at('#b/dhakaa/all/figures');
    ck((await p.$$('.fig-table tbody tr')).length === 11, w + ' figures rows');
    ck(!(await p.$('.fig-dates')), w + ' no dates');
    ck((await p.textContent('main .lead')).startsWith('من متن الفصل'), w + ' figures lead');
    ck((await p.textContent('main')).includes('علمًا') || (await p.textContent('.fig-count')).length > 0, w + ' figures count');
    await shot('figures');
    if (w === 1280) {
      await p.click('[data-act="fmode"][data-m="who"]'); await p.waitForTimeout(150);
      const seen = new Set();
      for (let k = 0; k < 30; k++) {
        (await p.$$eval('.who .opt', a => a.map(x => x.textContent))).forEach(n => seen.add(n));
        await p.click('.who .opt'); await p.waitForTimeout(40);
        await p.click('[data-act="whonext"]'); await p.waitForTimeout(40);
      }
      ck(seen.has('باكر وبراون') || seen.has('ستيفن نوفيكي'), w + ' who distractors include clue-less figures');
    }

    // ٩. الجدول الجامع والمواقف و«أي نظرية؟» وتمرين السلّم
    await at('#b/dhakaa/all/table');
    ck((await p.textContent('main .lead')).startsWith('النظريات العشر في جدول واحد'), w + ' table lead');
    const ipRow = await p.$$eval('.sum-table tbody tr', r => r[7].children[1].innerText.trim());
    ck(/—$/.test(ipRow), w + ' info-processing founders dash ' + ipRow);
    await at('#b/dhakaa/all/cases');
    ck((await p.textContent('main .lead')).includes('اختر الفئة التي يظهر فيها من تصنيف النظرية كما ورد في الكتاب'), w + ' cases lead');
    await at('#b/dhakaa/all/which');
    ck((await p.textContent('main .lead')).startsWith('تظهر عبارة من الكتاب'), w + ' which lead');
    await at('#b/dhakaa/info-processing/stages');
    await (await p.$$('[data-act="stmode"]'))[1].click(); await p.waitForTimeout(100);
    ck((await p.textContent('.stage-panel .drill p.small')) === 'رتّب العناصر كما وردت في الكتاب.', w + ' stage order prompt');

    // ١٠. «ترد أيضًا في» في الاتجاهين
    await at('#b/dhakaa/info-processing/card', 500);
    ck((await p.textContent('.also')).includes('نظريات النمو الإنساني'), w + ' also in nomow');
    await p.click('.also .row-link'); await p.waitForTimeout(600);
    ck((await p.evaluate(() => location.hash)) === '#b/nomow/info-processing/card', w + ' also link ' + await p.evaluate(() => location.hash));
    ck((await p.textContent('.also')).includes('نظريات الذكاء'), w + ' also in dhakaa');

    // ١١. الكتاب الأول باقٍ على نصوصه
    await at('#b/nomow/all/table', 500);
    ck((await p.textContent('main .lead')).startsWith('النظريات الإحدى عشرة في جدول واحد'), w + ' nomow table lead');
    await at('#b/nomow/all/cases');
    ck((await p.textContent('main .lead')).includes('اختر التطبيق التربوي الذي يظهر فيه من تطبيقات النظرية كما وردت في المذكرة'), w + ' nomow cases lead');
    await at('#b/nomow/psychoanalysis/card');
    ck((await p.textContent('.ctx-name')) === 'أولًا', w + ' nomow ordinal');
    hs = await p.$$eval('.sec-h', a => a.map(x => x.textContent.trim()));
    ck(hs.includes('التطبيقات التربوية'), w + ' nomow apps title');
    await p.click('.sourcebtn'); await p.waitForTimeout(300);
    ck((await p.textContent('#pageTitle')).startsWith('المذكرة، ص'), w + ' nomow dialog title');
    await p.keyboard.press('Escape');
    await at('#b/nomow/all/figures');
    if (await p.$('[data-act="fmode"][data-m="cards"]:not(.on)')) { await p.click('[data-act="fmode"][data-m="cards"]'); await p.waitForTimeout(100); }   // طريقة العرض محفوظة بالنطاق في الجلسة
    ck((await p.textContent('main .lead')).startsWith('من حواشي الفصل ومتنه'), w + ' nomow figures lead');
    await at('#b/nomow/cognitive/map');
    ck((await p.textContent('main .lead')).includes('من المذكرة'), w + ' nomow map lead');

    // حالة الجلسة في الذاكرة منفصلة لكل كتاب: ترتيب «أي نظرية؟» المخزّن لا ينتقل إلى الكتاب الآخر، ويُستعاد عند العودة
    const whichOf = async id => { await at('#b/' + id + '/all/which'); return { q: (await p.textContent('.which .qtext')).trim(), n: await p.textContent('.which .counter'), opts: await p.$$eval('.which [data-act="whpick"]', a => a.map(x => x.getAttribute('data-t'))) }; };
    const thIds = async id => p.evaluate(id => MT.books[id].theories.map(t => t.id), id);
    for (const [x, y] of [['nomow', 'dhakaa'], ['dhakaa', 'nomow']]) {
      const a = await whichOf(x), bb = await whichOf(y), ys = await thIds(y), yTexts = await p.evaluate(id => MT.books[id].which.map(z => z.text), y);
      ck(yTexts.some(t => AR(t) === bb.q || t === bb.q) && bb.opts.every(o => ys.includes(o)) && bb.n.endsWith(AR(yTexts.length)), w + ` which ${x}>${y} shows other book's item: ${bb.q.slice(0, 40)} ${bb.n}`);
      const back = await whichOf(x);
      ck(back.q === a.q, w + ` which back to ${x} not restored`);
    }
    await p.close();
  }
  await b.close();
  console.log('bad', JSON.stringify(bad)); console.log('errors', JSON.stringify(errors));
})();
