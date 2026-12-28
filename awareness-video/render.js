// تصيير إطارات الفيلم عبر Playwright.
// الاستعمال:
//   node render.js frames <outdir> <f1,f2,...>      إطارات محددة (اختبار)
//   node render.js range  <outdir> <from> <to>      مدى إطارات (to حصري)
//   node render.js events <out.json>                تصدير أحداث الصوت
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const [mode, a1, a2, a3] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu-vsync'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', e => { console.error('PAGE ERROR', e.message); });
  page.on('console', m => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
  await page.goto('file://' + path.resolve(__dirname, 'film.html') + '?render=1');
  await page.waitForFunction(() => window.FILM);
  const shot = async (f, file, q) => {
    const b64 = await page.evaluate(({ f, q }) => { window.FILM.render(f); return document.getElementById('c').toDataURL('image/jpeg', q).split(',')[1]; }, { f, q });
    fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  };
  if (mode === 'events') {
    const ev = await page.evaluate(() => window.FILM.audioEvents());
    fs.writeFileSync(a1, JSON.stringify(ev));
    console.log('tS', ev.tS, 'tFin', ev.tFin, 'allAware', ev.allAware, 'falls', ev.falls.length, 'snaps', ev.snaps.length, 'wakes', ev.wakes.length);
  } else if (mode === 'frames') {
    fs.mkdirSync(a1, { recursive: true });
    for (const f of a2.split(',').map(Number)) { const t0 = Date.now(); await shot(f, path.join(a1, `t_${String(f).padStart(5, '0')}.jpg`), .9); console.log('frame', f, Date.now() - t0, 'ms'); }
  } else if (mode === 'range') {
    fs.mkdirSync(a1, { recursive: true });
    const from = +a2, to = +a3;
    for (let f = from; f < to; f++) await shot(f, path.join(a1, `f_${String(f).padStart(5, '0')}.jpg`), .93);
  }
  await browser.close();
})();
