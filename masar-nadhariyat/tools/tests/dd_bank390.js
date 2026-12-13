// قوائم بنك الأسئلة (النظرية، والفئة، وحالة الأسئلة) على الهاتف والحاسوب للكتابين، ويجمع أخطاء الصفحة
// الخيارات المتوقعة من بيانات الكتاب: النظريات، وفئات الأسئلة B.categories، والنظريات التي لا أسئلة فيها معطّلة
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), vm = require('vm');
const OUT = (process.env.OUT || require('os').tmpdir() + '/');
const ROOT = path.join(__dirname, '..', '..');
const BOOKS = ['nomow', 'dhakaa'];
function loadBook(id) {
  const ctx = { window: { MT: { books: {} } } }; ctx.MT = ctx.window.MT;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'books', id, 'data', 'book.js'), 'utf8'), ctx);
  return ctx.MT.books[id];
}
const AR = s => String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
(async () => {
  const b = await chromium.launch(); const bad = [], errors = [];
  for (const id of BOOKS) {
    const B = loadBook(id);
    if (!B) { bad.push(id + ': book data not loaded'); continue; }
    const qs = B.questions || [];
    if (!qs.length) { bad.push(id + ': no questions in data'); continue; }
    const exp = {
      scope: ['كل النظريات'].concat(B.theories.map(t => t.title)),
      bankc: ['كل الفئات'].concat(Object.keys(B.categories || {}).map(k => B.categories[k]))
    };
    const expOff = B.theories.filter(t => !qs.some(q => q.theory === t.id)).map(t => t.title);
    for (const w of [390, 1280]) {
      const P = id + ' ' + w;
      const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
      p.on('pageerror', e => errors.push(id + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(id + ': ' + m.text()); });
      await p.goto((process.env.BASE || 'http://localhost:8090/') + `#b/${id}/all/bank`); await p.waitForTimeout(500);
      // عدد أسئلة البنك في «كل النظريات» من البيانات
      const cnt = await p.$eval('.bcount strong', e => e.textContent).catch(() => '');
      if (!cnt.includes(AR(qs.length))) bad.push(P + ' count ' + JSON.stringify(cnt) + ' expected ' + qs.length);
      for (const k of ['scope', 'bankc', 'bankst']) {
        if (!(await p.$(`.dd[data-dd="${k}"] .dd-btn`))) { bad.push(P + ' ' + k + ' missing'); continue; }
        await p.click(`.dd[data-dd="${k}"] .dd-btn`); await p.waitForTimeout(120);
        const r = await p.$eval(`.dd[data-dd="${k}"] .dd-list`, e => { const r = e.getBoundingClientRect(); return [r.left, r.right, innerWidth]; });
        if (r[0] < 0 || r[1] > r[2]) bad.push(P + ' ' + k + ' ' + r);
        const wrapped = await p.$$eval(`.dd[data-dd="${k}"] .dd-opt`, a => a.filter(x => x.getBoundingClientRect().height > 50).length);
        if (k !== 'scope' && wrapped) bad.push(P + ' ' + k + ' wrapped ' + wrapped);
        if (exp[k]) {
          const opts = await p.$$eval(`.dd[data-dd="${k}"] .dd-opt`, a => a.map(x => [x.querySelector('.dd-l').firstChild.textContent, x.classList.contains('off') ? 1 : 0]));
          const labels = opts.map(x => x[0]);
          if (JSON.stringify(labels) !== JSON.stringify(exp[k])) bad.push(P + ' ' + k + ' options ' + JSON.stringify(labels) + ' expected ' + JSON.stringify(exp[k]));
          if (k === 'scope') {
            const off = opts.filter(x => x[1]).map(x => x[0]);
            if (JSON.stringify(off) !== JSON.stringify(expOff)) bad.push(P + ' scope disabled ' + JSON.stringify(off) + ' expected ' + JSON.stringify(expOff));
          }
        }
        await p.mouse.move(1, 899); await p.waitForTimeout(80);
        if (k !== 'scope') await p.screenshot({ path: OUT + `dd_${id}_${k}_${w}.png` });
        await p.keyboard.press('Escape'); await p.waitForTimeout(80);
      }
      await p.close();
    }
  }
  await b.close(); console.log('bad', JSON.stringify(bad)); console.log('errors', JSON.stringify(errors));
})();
