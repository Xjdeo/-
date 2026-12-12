#!/usr/bin/env node
/* فحص بيانات كتاب قبل النشر: node tools/validate.js nomow */
const fs = require('fs'), path = require('path'), vm = require('vm');
const id = process.argv[2] || 'nomow';
const root = path.join(__dirname, '..');
const ctx = { window: {} }; ctx.window = ctx; ctx.MT = { books: {} }; ctx.window.MT = ctx.MT;
vm.runInNewContext(fs.readFileSync(path.join(root, 'books', id, 'data', 'book.js'), 'utf8'), ctx);
const B = ctx.MT.books[id];
let errs = [], warns = [];
const E = (m) => errs.push(m), W = (m) => warns.push(m);
const pages = new Set(B.pages);
const TH = {}; B.theories.forEach(t => TH[t.id] = t);
const EXCL = (p) => (p >= 225 && p <= 227) || (p >= 260 && p <= 266);
function chkPage(p, where, tid) {
  if (p == null) return;
  if (!pages.has(p)) E(`${where}: صفحة غير متاحة ${p}`);
  if (EXCL(p)) E(`${where}: صفحة من قسم مستبعد ${p}`);
  if (tid && TH[tid] && (p < TH[tid].from - 1 || p > TH[tid].to + 1)) W(`${where}: الصفحة ${p} خارج نطاق ${tid} (${TH[tid].from}–${TH[tid].to})`);
}
function chkText(s, where) {
  if (s == null) return;
  s = String(s);
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(s)) E(`${where}: رمز تعبيري`);
  if (/·\s*[0-9٠-٩]/.test(s)) E(`${where}: نقطة وسطى قبل رقم`);
  const ar = /[؀-ۿ]/.test(s);
  if (ar && /[0-9]/.test(s.replace(/\([^)]*[A-Za-z][^)]*\)/g, '').replace(/[A-Za-z][A-Za-z0-9 .,&'-]*\d{4}/g, ''))) W(`${where}: رقم غربي في نص عربي: ${s.slice(0, 60)}`);
  const o = (s.match(/«/g) || []).length, c = (s.match(/»/g) || []).length;
  if (o !== c) W(`${where}: علامات «» غير متوازنة`);
}
function walk(o, where, tid) {
  if (Array.isArray(o)) o.forEach((x, i) => walk(x, `${where}[${i}]`, tid));
  else if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (k === 'page') chkPage(o[k], where, tid); else walk(o[k], `${where}.${k}`, tid); });
  else if (typeof o === 'string') chkText(o, where);
}
B.theories.forEach(t => {
  walk(t.card, `${t.id}.card`, t.id); walk(t.stages, `${t.id}.stages`, t.id); walk(t.figures, `${t.id}.figures`, t.id);
  (t.topics || []).forEach((tp, i) => tp.nodes.forEach((n, j) => { chkText(n[0], `${t.id}.t${i}.n${j}`); chkText(n[1], `${t.id}.t${i}.n${j}`); n.slice(2).forEach(p => chkPage(p, `${t.id}.t${i}.n${j}`, t.id)); }));
  (t.comparisons || []).forEach(c => { chkPage(c.page, c.id, t.id); walk(c.rows, c.id); });
  if (!t.card) W(`${t.id}: لا بطاقة`);
  (t.figures || []).forEach(f => (f.clues || []).forEach((c, i) => { const nm = f.name.split(' (')[0]; nm.split(' ').filter(w => w.length > 2).forEach(w => { if (new RegExp('(^|[\\s«(،.])' + w + '($|[\\s»)،.])').test(c.text)) E(`${t.id}.${nm}.clue${i}: القرينة تكشف الاسم (${w})`); }); if (c.text.includes(t.title)) E(`${t.id}.${nm}.clue${i}: القرينة تكشف اسم النظرية`); }));
  if (t.stages) { const s = t.stages; if (!s.items || s.items.length < 3) E(`${t.id}.stages: أقل من ثلاثة عناصر`); (s.items || []).forEach((x, i) => { if (s.groups && s.groups.length && (x.group == null || !s.groups[x.group])) E(`${t.id}.stages[${i}]: مستوى غير صالح`); }); }
});
const ids = new Set();
B.questions.forEach(q => {
  const w = q.id; if (ids.has(w)) E(`${w}: معرّف مكرر`); ids.add(w);
  if (!TH[q.theory]) E(`${w}: نظرية غير معروفة`);
  if (!q.options || q.options.length !== 4) E(`${w}: ليست أربعة بدائل`);
  if (q.correct == null || q.correct < 0 || q.correct > 3) E(`${w}: correct غير صالح`);
  if (q.near === q.correct) E(`${w}: near يساوي correct`);
  if (!q.why) E(`${w}: لا تعليل`);
  // تعليل خطأ كل بديل: nearWhy للأقرب، وwrongWhy لكل بديل خاطئ آخر
  const ww = q.wrongWhy || {};
  [0, 1, 2, 3].forEach(i => { if (i === q.correct) return; const t = i === q.near ? q.nearWhy : ww[i]; if (!t) E(`${w}: لا تعليل لخطأ البديل ${i}`); });
  Object.keys(ww).forEach(k => { if (+k === q.correct || +k === q.near || !(+k >= 0 && +k <= 3)) E(`${w}: wrongWhy[${k}] في غير موضعه`); });
  [q.why, q.nearWhy].concat(Object.values(ww)).forEach(t => { const AD = '٠١٢٣٤٥٦٧٨٩'; ((t || '').match(/ص ([٠-٩]+)/g) || []).forEach(m => { const n = +m.slice(2).replace(/[٠-٩]/g, d => AD.indexOf(d)); if (n < 228 || n > 259) E(`${w}: إحالة إلى صفحة خارج النظريات (${n})`); }); if (((t || '').match(/«/g) || []).length !== ((t || '').match(/»/g) || []).length) E(`${w}: علامات تنصيص غير متوازنة`); });
  chkPage(q.page, w, q.theory); walk(q, w);
});
const pos = [0, 0, 0, 0]; B.questions.forEach(q => pos[q.correct]++);
B.exercises.forEach(x => { if (!TH[x.theory]) E(`${x.id}: نظرية غير معروفة`); (x.pages || [x.page]).forEach(p => chkPage(p, x.id, x.theory)); walk(x, x.id); if (x.type === 'match') { const r = x.pairs.map(p => p[1]); if (new Set(r).size !== r.length) W(`${x.id}: مقابل مكرر`); } });
const cpos = {}; B.cases.forEach(c => { if (!TH[c.theory]) E(`${c.id}: نظرية غير معروفة`); if (!c.options || c.correct == null || c.correct >= c.options.length) E(`${c.id}: خيارات أو جواب غير صالح`); const ap = (TH[c.theory].card && TH[c.theory].card.applications || []).map(a => a.title); if (ap.length && c.options.join('|') !== ap.join('|')) W(`${c.id}: خيارات الموقف لا تطابق عناوين التطبيقات في البطاقة`); chkPage(c.page, c.id, c.theory); walk(c, c.id); cpos[c.correct] = (cpos[c.correct] || 0) + 1; });
const KINDS = ['concept', 'application', 'stage', 'claim'], wcount = {};
(B.which || []).forEach(x => {
  const w = x.id; if (ids.has(w)) E(`${w}: معرّف مكرر`); ids.add(w);
  const t = TH[x.theory]; if (!t) { E(`${w}: نظرية غير معروفة`); return; }
  wcount[x.theory] = (wcount[x.theory] || 0) + 1;
  if (KINDS.indexOf(x.kind) < 0) E(`${w}: نوع غير معروف ${x.kind}`);
  if (!/^«[\s\S]+»$/.test(x.text || '')) E(`${w}: النص ليس اقتباسًا بين «»`);
  (x.pages || [x.page]).forEach(p => { chkPage(p, w, x.theory); if (p < t.from || p > t.to) E(`${w}: الصفحة ${p} خارج قسم النظرية`); });
  const giveaways = [t.title.replace(/^(نظرية|النظرية|نموذج|النظريات) /, '')].concat((t.figures || []).map(f => f.name.split(' (')[0].split(' ').slice(-1)[0]));
  giveaways.forEach(g => { if (g && g.length > 2 && x.text.includes(g)) E(`${w}: العبارة تكشف الجواب (${g})`); });
  walk(x, w);
});
B.theories.forEach(t => { if ((B.which || []).length && (wcount[t.id] || 0) < 3) W(`${t.id}: عبارات «أي نظرية؟» أقل من ثلاث`); });
console.log(`كتاب ${id}: ${B.theories.length} نظرية، ${B.questions.length} سؤالًا (مواضع الإجابة ${pos.join('/')})، ${B.exercises.length} تمرينًا، ${B.cases.length} موقفًا (مواضع ${JSON.stringify(cpos)})، ${(B.which || []).length} عبارة في «أي نظرية؟»`);
warns.forEach(w => console.log('WARN ' + w));
errs.forEach(e => console.log('ERR ' + e));
console.log(errs.length ? `ERR ${errs.length}` : 'ERR []');
process.exit(errs.length ? 1 : 0);
