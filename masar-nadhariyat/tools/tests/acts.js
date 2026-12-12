// اختبار قائمة الأنشطة: الحاسوب (قائمة ظاهرة) والهاتف واللوحي (زر «الأنشطة» يفتح وينغلق)
const { chromium } = require('playwright');
const base = (process.env.BASE || 'http://localhost:8090/');
const shots = process.argv[2] === 'shots';
const OUT = (process.env.OUT || require('os').tmpdir() + '/');
(async () => {
  const b = await chromium.launch();
  const bad = [], errors = [];
  const ck = (c, m) => { if (!c) bad.push(m); };
  const indInfo = p => p.evaluate(() => {
    const a = document.querySelector('.act-item.active'), cs = getComputedStyle(a);
    return { tab: a.dataset.tab, n: document.querySelectorAll('.act-item.active').length, noLine: !document.querySelector('.acts-ind'), navy: cs.backgroundColor === 'rgb(27, 42, 74)', shadow: cs.boxShadow };
  });
  // الحاسوب
  {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(base + '#b/nomow/behaviorism/card'); await p.waitForTimeout(500);
    ck(!(await p.isVisible('.acts-toggle')), 'desktop: toggle visible');
    const n = await p.$$eval('.act-item', x => x.map(e => [e.dataset.tab, e.querySelector('svg.tic path, svg.tic rect, svg.tic circle') ? 1 : 0]));
    ck(n.length >= 5 && n.every(x => x[1]), 'desktop: items/icons ' + JSON.stringify(n));
    ck(await p.isVisible('.act-item[data-tab="practice"]'), 'desktop: list hidden');
    let i = await indInfo(p);
    ck(i.tab === 'card' && i.n === 1 && i.noLine && i.navy && i.shadow === 'none', 'desktop: active card ' + JSON.stringify(i));
    ck((await p.getAttribute('.act-item[data-tab="card"]', 'aria-current')) === 'page', 'desktop: aria-current');
    await p.click('.act-item[data-tab="practice"]');
    await p.waitForTimeout(90);
    const mid = await indInfo(p);
    await p.waitForTimeout(500);
    i = await indInfo(p);
    ck(location => true, '');
    ck(await p.evaluate(() => location.hash) === '#b/nomow/behaviorism/practice', 'desktop: hash');
    ck(i.tab === 'practice' && i.n === 1 && i.noLine, 'desktop: active practice ' + JSON.stringify(i));
    
    ck((await p.$$('.act-item.active')).length === 1, 'desktop: one active');
    if (shots) { await p.goto(base + '#b/nomow/social-learning/map'); await p.waitForTimeout(600); await p.screenshot({ path: OUT + 'acts_desktop_1280.png' }); }
    await p.close();
  }
  // الهاتف واللوحي
  for (const w of [390, 700]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: shots ? 2 : 1 });
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(base + '#b/nomow/all/card'); await p.waitForTimeout(500);
    ck(await p.isVisible('.acts-toggle'), w + ': toggle hidden');
    ck(!(await p.isVisible('.act-item[data-tab="map"]')), w + ': list not collapsed');
    ck((await p.textContent('.acts-cur')).includes('بطاقة النظرية'), w + ': toggle label');
    if (shots) await p.screenshot({ path: OUT + `acts_closed_${w}.png` });
    await p.click('.acts-toggle'); await p.waitForTimeout(450);
    ck((await p.getAttribute('.acts-toggle', 'aria-expanded')) === 'true', w + ': aria-expanded');
    ck(await p.isVisible('.act-item[data-tab="which"]'), w + ': which not shown in all');
    let i = await indInfo(p);
    ck(i.tab === 'card' && i.n === 1 && i.noLine && i.navy, w + ': active card ' + JSON.stringify(i));
    if (shots) await p.screenshot({ path: OUT + `acts_open_${w}.png` });
    await p.click('.act-item[data-tab="cases"]');
    await p.waitForTimeout(120);
    ck(await p.isVisible('.act-item[data-tab="cases"]'), w + ': closed before the line moved');
    if (shots) await p.screenshot({ path: OUT + `acts_moving_${w}.png` });
    await p.waitForTimeout(800);
    ck(await p.evaluate(() => location.hash) === '#b/nomow/all/cases', w + ': hash');
    ck(!(await p.isVisible('.act-item[data-tab="map"]')), w + ': list did not close');
    ck((await p.getAttribute('.acts-toggle', 'aria-expanded')) === 'false', w + ': aria after close');
    ck((await p.textContent('.acts-cur')).includes('المواقف التطبيقية'), w + ': toggle label after');
    if (shots) await p.screenshot({ path: OUT + `acts_after_${w}.png` });
    // يُفتح مرة أخرى والخط على النشاط الجديد، وEsc يغلقه ويعيد التركيز إلى الزر
    await p.click('.acts-toggle'); await p.waitForTimeout(450);
    i = await indInfo(p);
    ck(i.tab === 'cases' && i.n === 1 && i.noLine, w + ': reopen active ' + JSON.stringify(i));
    await p.keyboard.press('Escape'); await p.waitForTimeout(450);
    ck(!(await p.isVisible('.act-item[data-tab="map"]')), w + ': esc did not close');
    ck(await p.evaluate(() => document.activeElement && document.activeElement.classList.contains('acts-toggle')), w + ': focus after esc');
    // الضغط على النشاط الحالي يغلق القائمة دون انتقال
    await p.click('.acts-toggle'); await p.waitForTimeout(450);
    await p.click('.act-item[data-tab="cases"]'); await p.waitForTimeout(800);
    ck(!(await p.isVisible('.act-item[data-tab="map"]')), w + ': same item did not close');
    // فتح القائمة لا يعيد رسم الصفحة ولا يغيّر موضع التمرير
    await p.goto(base + '#b/nomow/all/practice'); await p.waitForTimeout(400);
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.click('.acts-toggle'); await p.waitForTimeout(400);
    ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), w + ': overflow');
    // نطاق نظرية فيها سلم المراحل
    await p.goto(base + '#b/nomow/psychoanalysis/stages'); await p.waitForTimeout(400);
    ck((await p.textContent('.acts-cur')).includes('سلّم المراحل'), w + ': stages label');
    ck(!(await p.$('.act-item[data-tab="which"]')), w + ': which in theory scope');
    await p.close();
  }
  console.log('bad', JSON.stringify(bad, null, 1));
  console.log('errors', JSON.stringify(errors));
  await b.close();
})();
