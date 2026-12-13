const { chromium } = require('playwright');
const base = (process.env.BASE || 'http://localhost:8090/'), OUT = (process.env.OUT || require('os').tmpdir() + '/');
const shots = process.argv[2] === 'shots';
(async () => {
  const b = await chromium.launch(); const bad = [], errors = [];
  const ck = (c, m) => { if (!c) bad.push(m); };
  const shot = async (p, n) => { if (shots) await p.screenshot({ path: OUT + n }); };
  for (const w of [1280, 390]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: shots ? 2 : 1 });
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(base); await p.evaluate(() => localStorage.clear());
    await p.goto(base + '#b/nomow/attachment/card'); await p.waitForTimeout(500);
    ck(await p.evaluate(() => !document.querySelector('select')), w + ' no native select');
    const btn = '.dd[data-dd="scope"] .dd-btn';
    ck((await p.textContent(btn)).includes('نظرية التعلق') && (await p.textContent(btn + ' .dd-n')) === '٦', w + ' button label');
    await p.click(btn); await p.waitForTimeout(150);
    ck(await p.isVisible('.dd[data-dd="scope"] .dd-list'), w + ' list open');
    ck((await p.getAttribute(btn, 'aria-expanded')) === 'true', w + ' aria-expanded');
    const nums = await p.$$eval('.dd[data-dd="scope"] .dd-opt .dd-n', a => a.map(x => x.textContent));
    ck(nums.join(',') === 'ك,١,٢,٣,٤,٥,٦,٧,٨,٩,١٠,١١', w + ' numbering ' + nums);
    const on = await p.$$eval('.dd[data-dd="scope"] .dd-opt.on', a => a.map(x => x.getAttribute('data-v')));
    ck(on.join() === 'attachment', w + ' on ' + on);
    ck(await p.$eval('.dd[data-dd="scope"] .dd-opt.on .dd-ok', e => getComputedStyle(e).opacity === '1'), w + ' check visible');
    ck(await p.$eval('.dd[data-dd="scope"] .dd-opt.on', e => getComputedStyle(e).backgroundColor === 'rgb(243, 224, 174)'), w + ' gold');
    ck(await p.$eval('.dd[data-dd="scope"] .dd-list', e => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.top >= 0; }), w + ' list in viewport');
    ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), w + ' overflow open');
    await p.mouse.move(1, 899); await p.waitForTimeout(100);
    await shot(p, `dd_scope_${w}.png`);
    // click another: highlight moves first, then navigates
    await p.click('.dd[data-dd="scope"] .dd-opt[data-v="behaviorism"]'); await p.waitForTimeout(80);
    ck((await p.$$eval('.dd[data-dd="scope"] .dd-opt.on', a => a.map(x => x.getAttribute('data-v')))).join() === 'behaviorism', w + ' moved before nav');
    await p.waitForTimeout(500);
    ck((await p.evaluate(() => location.hash)) === '#b/nomow/behaviorism/card', w + ' navigated ' + await p.evaluate(() => location.hash));
    ck(!(await p.isVisible('.dd[data-dd="scope"] .dd-list')), w + ' closed after pick');
    // keyboard
    await p.focus(btn); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(100);
    ck(await p.isVisible('.dd[data-dd="scope"] .dd-list'), w + ' kb open');
    ck(await p.evaluate(() => document.activeElement.classList.contains('dd-list')), w + ' focus in list');
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
    ck((await p.$eval('.dd[data-dd="scope"] .dd-opt.act', e => e.getAttribute('data-v'))) === 'psychosocial', w + ' kb active');
    await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    ck(!(await p.isVisible('.dd[data-dd="scope"] .dd-list')) && (await p.evaluate(() => document.activeElement.classList.contains('dd-btn'))), w + ' esc closes, focus back');
    ck((await p.evaluate(() => location.hash)) === '#b/nomow/behaviorism/card', w + ' esc no change');
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('End'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    ck((await p.evaluate(() => location.hash)) === '#b/nomow/ecological/card', w + ' kb enter ' + await p.evaluate(() => location.hash));
    // click outside closes
    await p.click(btn); await p.waitForTimeout(100); await p.click('h1'); await p.waitForTimeout(100);
    ck(!(await p.isVisible('.dd[data-dd="scope"] .dd-list')), w + ' outside closes');
    // disabled items on stages
    await p.goto(base + '#b/nomow/psychoanalysis/stages'); await p.waitForTimeout(400);
    await p.click(btn); await p.waitForTimeout(100);
    const off = await p.$$eval('.dd[data-dd="scope"] .dd-opt.off', a => a.map(x => x.getAttribute('data-v')));
    ck(off.includes('behaviorism') && off.includes('attachment'), w + ' off items ' + off);
    await p.click('.dd[data-dd="scope"] .dd-opt[data-v="behaviorism"]', { force: true }); await p.waitForTimeout(450);
    ck((await p.evaluate(() => location.hash)) === '#b/nomow/psychoanalysis/stages', w + ' disabled not picked');
    await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    // all scope via list
    await p.click(btn); await p.click('.dd[data-dd="scope"] .dd-opt.all'); await p.waitForTimeout(450);
    ck((await p.evaluate(() => location.hash)) === '#b/nomow/all/stages', w + ' all pick');
    ck((await p.textContent(btn + ' .dd-n')) === 'ك', w + ' all badge');
    // match drill in stages (psychoanalysis age match): open the first stage drill tab with match
    await p.goto(base + '#b/nomow/psychosocial/stages'); await p.waitForTimeout(400);
    const tabs = await p.$$('[data-act="stmode"]');
    await tabs[2].click(); await p.waitForTimeout(300);
    const rows = await p.$$('.dd[data-dd="mpick"]');
    ck(rows.length >= 3, w + ' mpick rows ' + rows.length);
    ck((await p.textContent('.dd[data-dd="mpick"] .dd-btn')).includes('اختر…'), w + ' placeholder');
    // pick first option in every row
    const n = rows.length;
    for (let i = 0; i < n; i++) {
      await p.click(`.dd[data-dd="mpick"][data-i="${i}"] .dd-btn`); await p.waitForTimeout(60);
      if (i === n - 1) {
        ck(await p.$eval(`.dd[data-dd="mpick"][data-i="${i}"] .dd-list`, e => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.top >= 0; }), w + ' last list in viewport');
        const mn = await p.$$eval(`.dd[data-dd="mpick"][data-i="${i}"] .dd-opt .dd-n`, a => a.map(x => x.textContent));
        ck(mn[0] === '١' && mn.length === n, w + ' mpick numbering ' + mn);
        await p.mouse.move(1, 899); await p.waitForTimeout(80);
        await shot(p, `dd_match_${w}.png`);
      }
      await p.click(`.dd[data-dd="mpick"][data-i="${i}"] .dd-opt:nth-child(${i + 1})`); await p.waitForTimeout(420);
      ck(await p.evaluate(i => document.activeElement && document.activeElement.closest('.dd[data-i="' + i + '"]') !== null, i), w + ' focus kept row ' + i);
    }
    ck(!(await p.$eval('[data-act="dcheck"]', e => e.disabled)), w + ' check enabled');
    await p.click('[data-act="dcheck"]'); await p.waitForTimeout(200);
    ck(await p.$$eval('.dd[data-dd="mpick"] .dd-btn', a => a.every(x => x.disabled)), w + ' disabled after check');
    ck(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), w + ' overflow match');
    await shot(p, `dd_match_checked_${w}.png`);
    // bank
    await p.goto(base + '#b/nomow/all/bank'); await p.waitForTimeout(400);
    ck((await p.$$('.btools .dd')).length === 2 && (await p.$$('.scopebar .dd')).length === 1, w + ' bank dds');
    await p.click('.dd[data-dd="bankc"] .dd-btn'); await p.waitForTimeout(100);
    const cn = await p.$$eval('.dd[data-dd="bankc"] .dd-opt', a => a.map(x => x.querySelector('.dd-n').textContent + ' ' + x.querySelector('.dd-l').textContent));
    ck(cn[0].startsWith('ك') && cn[1].startsWith('١') && cn.length === 6, w + ' cat list ' + cn);
    await p.mouse.move(1, 899); await p.waitForTimeout(80);
    await shot(p, `dd_bank_${w}.png`);
    await p.click('.dd[data-dd="bankc"] .dd-opt[data-v="definitions"]'); await p.waitForTimeout(450);
    ck((await p.textContent('.dd[data-dd="bankc"] .dd-btn')).includes('التعريفات'), w + ' cat picked');
    ck(await p.evaluate(() => document.activeElement.closest('.dd[data-dd="bankc"]') !== null), w + ' bank focus kept');
    await p.close();
  }
  await b.close();
  console.log('bad', JSON.stringify(bad)); console.log('errors', JSON.stringify(errors));
})();
