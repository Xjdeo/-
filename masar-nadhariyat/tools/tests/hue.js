const { chromium } = require('playwright');
const base = (process.env.BASE || 'http://localhost:8090/'), OUT = (process.env.OUT || require('os').tmpdir() + '/');
const shots = process.argv[2] === 'shots';
(async () => {
  const b = await chromium.launch(); const bad = [], errors = [];
  const ck = (c, m) => { if (!c) bad.push(m); };
  for (const w of [1280, 390]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: shots ? 2 : 1 });
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(base); await p.evaluate(() => localStorage.clear());
    await p.goto(base + '#b/nomow/all/card'); await p.waitForTimeout(600);
    const folds = await p.$$eval('details[data-fold^="card:"]', d => d.map(x => [x.open, getComputedStyle(x).borderInlineStartColor || getComputedStyle(x).borderRightColor, getComputedStyle(x.querySelector('.t-num')).backgroundColor]));
    ck(folds.length === 11 && folds.every(f => !f[0]), w + ' folds closed ' + folds.length);
    const cols = new Set(folds.map(f => f[2])); ck(cols.size === 11, w + ' distinct hues ' + cols.size);
    ck(folds.every(f => f[1] === f[2]), w + ' border = badge color');
    const btn = '[data-act="foldall"]';
    ck((await p.textContent(btn)).includes('افتح الكل'), w + ' label open');
    if (shots) await p.mouse.move(1, 899); await p.waitForTimeout(250); await p.screenshot({ path: OUT + `hue_closed_${w}.png` });
    await p.click(btn); await p.waitForTimeout(300);
    ck(await p.$$eval('details[data-fold^="card:"]', d => d.every(x => x.open)), w + ' all opened');
    ck((await p.textContent(btn)).includes('اطوِ الكل'), w + ' label close');
    ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), w + ' overflow card all');
    if (shots) {
      await p.evaluate(() => { const d = document.querySelector('details[data-fold="card:behaviorism"]'); window.scrollTo(0, d.getBoundingClientRect().top + scrollY - 260); });
      await p.waitForTimeout(200); await p.mouse.move(1, 899); await p.waitForTimeout(250); await p.screenshot({ path: OUT + `hue_transition_${w}.png` });
    }
    // manual close one -> label back
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.click('details[data-fold="card:psychoanalysis"] > summary'); await p.waitForTimeout(250);
    ck((await p.textContent(btn)).includes('افتح الكل'), w + ' label after manual close');
    await p.click(btn); await p.waitForTimeout(200);
    ck(await p.$$eval('details[data-fold^="card:"]', d => d.every(x => x.open)), w + ' reopen all');
    await p.click(btn); await p.waitForTimeout(200);
    ck(await p.$$eval('details[data-fold^="card:"]', d => d.every(x => !x.open)), w + ' close all');
    // state survives rerender (switch selftest)
    await p.click(btn); await p.waitForTimeout(200);
    await p.goto(base + '#b/nomow/all/map'); await p.waitForTimeout(400);
    await p.goto(base + '#b/nomow/all/card'); await p.waitForTimeout(400);
    ck(await p.$$eval('details[data-fold^="card:"]', d => d.every(x => x.open)), w + ' persists after nav');
    ck((await p.textContent(btn)).includes('اطوِ الكل'), w + ' label persists');
    // map tab
    await p.goto(base + '#b/nomow/all/map'); await p.waitForTimeout(400);
    ck((await p.$$('details[data-fold^="map:"]')).length === 11, w + ' map folds');
    await p.click(btn); await p.waitForTimeout(250);
    ck(await p.$$eval('details[data-fold^="map:"]', d => d.every(x => x.open)), w + ' map all open');
    ck(await p.$$eval('details[data-fold^="tbl:"]', d => d.every(x => !x.open)), w + ' tables stay closed');
    ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), w + ' overflow map');
    if (shots) { await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(100); await p.mouse.move(1, 899); await p.waitForTimeout(250); await p.screenshot({ path: OUT + `hue_map_${w}.png` }); }
    // single card
    await p.goto(base + '#b/nomow/attachment/card'); await p.waitForTimeout(500);
    ck((await p.$$('.sec-h')).length >= 4, w + ' sec heads');
    ck((await p.$$('.founder')).length === 2, w + ' founders 2');
    ck((await p.$$('.concept')).length === 7, w + ' concepts 7');
    const appn = await p.$$eval('.app-n', a => a.map(x => x.textContent)); ck(appn.join(',') === '١,٢,٣,٤,٥', w + ' app nums ' + appn);
    ck(!(await p.$(btn)), w + ' no foldall single');
    ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), w + ' overflow single');
    if (shots) {
      await p.mouse.move(1, 899); await p.waitForTimeout(250); await p.screenshot({ path: OUT + `hue_single_${w}.png` });
      await p.evaluate(() => { const s = document.querySelectorAll('.card-sec')[2]; window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 90); });
      await p.waitForTimeout(150); await p.mouse.move(1, 899); await p.waitForTimeout(250); await p.screenshot({ path: OUT + `hue_single2_${w}.png` });
    }
    // selftest mode still works in single
    await p.check('[data-chg="selftest"]'); await p.waitForTimeout(300);
    ck((await p.$$('.reveal button')).length > 5, w + ' selftest reveal');
    await p.click('.def-box .reveal button'); await p.waitForTimeout(250);
    ck((await p.$$('.def-box .q-text')).length >= 1, w + ' def revealed');
    await p.uncheck('[data-chg="selftest"]'); await p.waitForTimeout(200);
    // book page & stages & figures
    await p.goto(base + '#b/nomow'); await p.waitForTimeout(400);
    if (shots) { await p.evaluate(() => { const s = document.querySelector('.theory-list'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 80); }); await p.waitForTimeout(100); await p.mouse.move(1, 899); await p.waitForTimeout(250); await p.screenshot({ path: OUT + `hue_book_${w}.png` }); }
    await p.goto(base + '#b/nomow/all/stages'); await p.waitForTimeout(400);
    ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), w + ' overflow stages');
    if (shots && w === 1280) await p.mouse.move(1, 899); await p.waitForTimeout(250); await p.screenshot({ path: OUT + `hue_stages_${w}.png` });
    await p.goto(base + '#b/nomow/all/figures'); await p.waitForTimeout(400);
    const fc = await p.$$eval('.fig-table .th-main', a => new Set(a.map(x => getComputedStyle(x).color)).size); ck(fc >= 10, w + ' fig hues ' + fc);
    await p.close();
  }
  await b.close();
  console.log('bad', JSON.stringify(bad)); console.log('errors', JSON.stringify(errors));
})();
