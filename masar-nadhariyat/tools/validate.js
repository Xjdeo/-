#!/usr/bin/env node
/* فحص بيانات كتاب قبل النشر: node tools/validate.js nomow
   الكتاب الذي فيه pageRanges (مثل dhakaa) تُحسب صفحاته المستبعدة منها، وتُفحص فيه الحدود الدنيا (minimums)
   وتمرين «صنّف» والمدخل (preface) وأشكال الكتاب (images). */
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
const AD = '٠١٢٣٤٥٦٧٨٩';
const RANGES = B.pageRanges || null;
const inRanges = (p) => RANGES.some(r => p >= r[0] && p <= r[1]);
const EXCL = RANGES ? (p) => !inRanges(p) : (p) => (p >= 225 && p <= 227) || (p >= 260 && p <= 266);
const LO = Math.min.apply(null, B.theories.map(t => t.from)), HI = Math.max.apply(null, B.theories.map(t => t.to));
const inScope = RANGES ? inRanges : (n) => n >= LO && n <= HI;
// صفحات مادة النظرية: قسمها، وما تحيل إليه بطاقتها وخريطتها (كمادة الذكاء الانفعالي الموزعة على نظريتيه)
function pagesOf(o, acc) { if (Array.isArray(o)) o.forEach(x => pagesOf(x, acc)); else if (o && typeof o === 'object') Object.keys(o).forEach(k => { if ((k === 'page' || k === 'from' || k === 'to') && typeof o[k] === 'number') acc.add(o[k]); else pagesOf(o[k], acc); }); return acc; }
const MAT = {}; B.theories.forEach(t => { const s = new Set(); for (let p = t.from; p <= t.to; p++) s.add(p); pagesOf(t.card, s); (t.topics || []).forEach(tp => tp.nodes.forEach(n => n.slice(2).forEach(p => s.add(p)))); MAT[t.id] = s; });
const NATURE = new Set(); ((B.preface && B.preface.sections) || []).forEach(sc => { if (sc.id === 'nature') pagesOf(sc, NATURE); });
function chkPage(p, where, tid) {
  if (p == null) return;
  if (!pages.has(p)) E(`${where}: صفحة غير متاحة ${p}`);
  if (EXCL(p)) E(`${where}: صفحة من قسم مستبعد ${p}`);
  if (tid && TH[tid] && (p < TH[tid].from - 1 || p > TH[tid].to + 1) && !(MAT[tid] && MAT[tid].has(p))) W(`${where}: الصفحة ${p} خارج نطاق ${tid} (${TH[tid].from}–${TH[tid].to})`);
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
  (t.images || []).forEach(im => { chkPage(im.page, `${t.id}.${im.id}`, t.id); chkText(im.caption, `${t.id}.${im.id}`); if (!im.file || !fs.existsSync(path.join(root, 'books', id, im.file))) E(`${t.id}.${im.id}: ملف الشكل غير موجود (${im.file})`); });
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
  [q.why, q.nearWhy].concat(Object.values(ww)).forEach(t => { ((t || '').match(/ص ([٠-٩]+)/g) || []).forEach(m => { const n = +m.slice(2).replace(/[٠-٩]/g, d => AD.indexOf(d)); if (!inScope(n)) E(`${w}: إحالة إلى صفحة خارج النظريات (${n})`); }); if (((t || '').match(/«/g) || []).length !== ((t || '').match(/»/g) || []).length) E(`${w}: علامات تنصيص غير متوازنة`); });
  chkPage(q.page, w, q.theory); walk(q, w);
});
const pos = [0, 0, 0, 0]; B.questions.forEach(q => pos[q.correct]++);
B.exercises.forEach(x => { if (!TH[x.theory]) E(`${x.id}: نظرية غير معروفة`); (x.pages || [x.page]).forEach(p => chkPage(p, x.id, x.theory)); walk(x, x.id); if (x.type === 'match') { const r = x.pairs.map(p => p[1]); if (new Set(r).size !== r.length) W(`${x.id}: مقابل مكرر`); }
  if (x.type === 'classify') { const cs = x.categories || [], used = new Set(); if (cs.length < 2) E(`${x.id}: فئات أقل من اثنتين`); (x.items || []).forEach(it => { if (cs.indexOf(it[1]) < 0) E(`${x.id}: فئة غير معروفة (${it[1]})`); used.add(it[1]); }); cs.forEach(c => { if (!used.has(c)) E(`${x.id}: فئة بلا عنصر (${c})`); }); const ls = (x.items || []).map(it => it[0]); if (new Set(ls).size !== ls.length) E(`${x.id}: عنصر مكرر`); }
  if (['order', 'match', 'classify'].indexOf(x.type) < 0) E(`${x.id}: نوع تمرين غير معروف ${x.type}`); });
const cpos = {}; B.cases.forEach(c => { if (!TH[c.theory]) E(`${c.id}: نظرية غير معروفة`); if (!c.options || c.correct == null || c.correct >= c.options.length) E(`${c.id}: خيارات أو جواب غير صالح`); const ap = (TH[c.theory].card && TH[c.theory].card.applications || []).map(a => a.title); if (B.casesFrom !== 'categories' && ap.length && c.options.join('|') !== ap.join('|')) W(`${c.id}: خيارات الموقف لا تطابق عناوين التطبيقات في البطاقة`); chkPage(c.page, c.id, c.theory); walk(c, c.id); cpos[c.correct] = (cpos[c.correct] || 0) + 1; });
const KINDS = ['concept', 'application', 'stage', 'claim', 'example', 'process'], wcount = {};
(B.which || []).forEach(x => {
  const w = x.id; if (ids.has(w)) E(`${w}: معرّف مكرر`); ids.add(w);
  const t = TH[x.theory]; if (!t) { E(`${w}: نظرية غير معروفة`); return; }
  wcount[x.theory] = (wcount[x.theory] || 0) + 1;
  if (KINDS.indexOf(x.kind) < 0) E(`${w}: نوع غير معروف ${x.kind}`);
  if (!/^«[\s\S]+»$/.test(x.text || '')) E(`${w}: النص ليس اقتباسًا بين «»`);
  (x.pages || [x.page]).forEach(p => { chkPage(p, w, x.theory); if ((p < t.from || p > t.to) && !(RANGES && (MAT[t.id].has(p) || NATURE.has(p)))) E(`${w}: الصفحة ${p} خارج قسم النظرية`); });
  const tparts = t.title.replace(/^(نظرية|النظرية|نموذج|النظريات|منحى) /, '').split(/ \(|\)/).map(x => x.trim()).filter(Boolean);
  const giveaways = tparts.concat((t.figures || []).map(f => f.name.split(' (')[0].split(' ').slice(-1)[0]));
  giveaways.forEach(g => { if (g && g.length > 2 && x.text.includes(g)) E(`${w}: العبارة تكشف الجواب (${g})`); });
  walk(x, w);
});
B.theories.forEach(t => { if ((B.which || []).length && (wcount[t.id] || 0) < 3) W(`${t.id}: عبارات «أي نظرية؟» أقل من ثلاث`); });
// الحدود الدنيا بقرار المالك (meta.minimums)، والاستثناء المسوَّغ في minimums.except
const MIN = B.minimums;
if (MIN) B.theories.forEach(t => {
  const ex = (MIN.except || {})[t.id] || {};
  const n = { questions: B.questions.filter(q => q.theory === t.id).length, exercises: B.exercises.filter(x => x.theory === t.id).length, cases: B.cases.filter(x => x.theory === t.id).length, which: (B.which || []).filter(x => x.theory === t.id).length };
  Object.keys(n).forEach(k => { const need = ex[k] != null ? ex[k] : MIN[k]; if (need != null && n[k] < need) E(`${t.id}: ${k} ${n[k]} أقل من الحد ${need}`); });
});
if (B.preface) (B.preface.sections || []).forEach(sc => { walk(sc.items, `preface.${sc.id}`); (sc.items || []).forEach((it, i) => { if (!/^«[\s\S]+»$/.test(it.text || '')) E(`preface.${sc.id}[${i}]: النص ليس اقتباسًا بين «»`); }); });
walk((B.typos || []).map(t => ({ page: t.page, text: t.text })), 'typos');
console.log(`كتاب ${id}: ${B.theories.length} نظرية، ${B.questions.length} سؤالًا (مواضع الإجابة ${pos.join('/')})، ${B.exercises.length} تمرينًا، ${B.cases.length} موقفًا (مواضع ${JSON.stringify(cpos)})، ${(B.which || []).length} عبارة في «أي نظرية؟»`);
warns.forEach(w => console.log('WARN ' + w));
errs.forEach(e => console.log('ERR ' + e));
console.log(errs.length ? `ERR ${errs.length}` : 'ERR []');
process.exit(errs.length ? 1 : 0);
