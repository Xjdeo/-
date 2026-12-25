// فحص سلامة البيانات: node tools/validate.js  (كل الكتب الجاهزة وقائمة الكتب)
//                     node tools/validate.js books/harthi  (كتاب واحد)
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
function load(files) { const w = {}; w.window = w; vm.createContext(w); files.forEach(f => vm.runInContext(fs.readFileSync(f, 'utf8'), w)); return w.MASAR; }
function checkBook(dir) {
  const M = load(['course.js', 'questions.js', 'notes.js'].map(f => path.join(dir, 'data', f))); const err = [];
  M.questions.forEach(q => { const u = M.units.find(x => x.id === q.unit); const t = u && u.topics[q.topic]; if (!t) { err.push(q.id + ' topic'); return; }
    if ((q.page < t.from || q.page > t.to) && !(t.extra || []).includes(q.page)) err.push(q.id + ' page ' + q.page + ' outside topic ' + t.from + '-' + t.to);   // extra المحور يقبل صفحات من خارجه (أسئلة الوحدة السابعة الجامعة في irshad)
    if (q.options.length !== 4 || new Set(q.options).size !== 4) err.push(q.id + ' options'); if (q.near === q.correct) err.push(q.id + ' near==correct'); });
  M.units.forEach(u => u.topics.forEach(t => t.nodes.forEach(n => { if ((n[2] < t.from || n[2] > t.to) && !(t.extra || []).includes(n[2])) err.push(u.id + ' «' + t.title + '» node «' + n[0] + '» p' + n[2] + ' outside ' + t.from + '-' + t.to); })));
  const miss = p => (M.course.missingPages || []).some(m => p >= m.from && p <= m.to);
  for (let p = M.course.firstPage || 1; p <= M.course.pageCount; p++) if (!miss(p) && !fs.existsSync(path.join(dir, 'pages', 'p-' + String(p).padStart(2, '0') + '.webp'))) err.push('missing page image ' + p);
  /* نوع المحتوى في الخلاصة (data/kinds.js): يجب أن يطابق المحاور وعقد المستوى الأول والجداول */
  const kf = path.join(dir, 'data', 'kinds.js'), KN = ['def', 'div', 'seq', 'rule', 'aim', 'cmp'];
  if (fs.existsSync(kf)) {
    const K = load([kf]).kinds || {};
    Object.keys(K).forEach(uid => { const u = M.units.find(x => x.id === uid), k = K[uid]; if (!u) { err.push('kinds unit ' + uid); return; }
      if ((k.t || []).length !== u.topics.length) err.push('kinds ' + uid + ' topics ' + (k.t || []).length + ' != ' + u.topics.length);
      (k.t || []).forEach((v, i) => { const t = u.topics[i]; if (!t || v === null) return;
        if (typeof v === 'string') { if (!KN.includes(v)) err.push('kinds ' + uid + ' t' + i + ' ' + v); return; }
        Object.entries(v).forEach(([term, kk]) => { const n = t.nodes.find(x => x[0] === term && !((x[x.length - 1] || {}).lv > 1));
          if (!n) err.push('kinds ' + uid + ' t' + i + ' node «' + term + '» not a level-1 node'); if (!KN.includes(kk)) err.push('kinds ' + uid + ' «' + term + '» ' + kk); }); });
      Object.entries(k.c || {}).forEach(([cid, kk]) => { if (!u.comparisons.some(c => c.id === cid)) err.push('kinds ' + uid + ' table ' + cid); if (!KN.includes(kk)) err.push('kinds ' + uid + ' table ' + cid + ' ' + kk); }); });
  }
  /* سلّم المراحل (data/ladders.js، اختياري): محور موجود، وrep/after تطابق عناصر الخلاصة ترتيبًا وعنوانًا، وثلاث درجات على الأقل بصفحات داخل الوحدة */
  const lf = path.join(dir, 'data', 'ladders.js');
  if (fs.existsSync(lf)) {
    const L = load([lf]).ladders || {}, bp = path.join(dir, 'data', 'brief.js'), BR = fs.existsSync(bp) ? load([bp]).brief : null;
    Object.keys(L).forEach(uid => { const u = M.units.find(x => x.id === uid); if (!u) { err.push('ladders unit ' + uid); return; }
      L[uid].forEach(x => { const w = 'ladder ' + uid + ' t' + x.t + ' «' + x.title + '» ', t = u.topics[x.t]; if (!t) { err.push(w + 'topic'); return; }
        const nodes = BR ? BR[uid].t[x.t].items : t.nodes;
        (x.rep || []).concat(x.after ? [x.after] : []).forEach(k => { if (!nodes[k[0]] || nodes[k[0]][0] !== k[1]) err.push(w + 'item ' + k); });
        if (!['steps', 'stages', 'pyramid'].includes(x.kind)) err.push(w + 'kind'); if (!['text', 'drawn'].includes(x.src)) err.push(w + 'src');
        if (x.kind === 'pyramid' && x.src !== 'drawn') err.push(w + 'pyramid not drawn');
        if (x.cut && !(x.after && nodes[x.after[0]][1].includes(x.cut))) err.push(w + 'cut');
        nodes.forEach((n, i) => { if (!(x.rep || []).some(k => k[0] === i) && x.rep && ((n[n.length - 1] || {}).lv || 1) <= 2 && x.steps.some(s => s[0] === n[0]) && !x.same) err.push(w + 'item «' + n[0] + '» repeats a step'); });
        if ((x.steps || []).length < 3) err.push(w + 'steps < 3');
        x.steps.forEach(s => { if (s.length < 4 || s.length > 5 || !s[0] || typeof s[3] !== 'number' || s[3] < u.from || s[3] > u.to || (s.length === 5 && !(s[4] > s[3] && s[4] <= u.to))) err.push(w + 'step «' + s[0] + '» page ' + s[3]); if (/·\s*[٠-٩0-9]/.test(s.join(' '))) err.push(w + '· before digit'); }); }); });
  }
  /* الخلاصة المختصرة (data/brief.js، اختيارية): محور لكل محور، وعناصر بصفحات داخل المحور، ومستويان فقط، وجداول موجودة */
  const bf = path.join(dir, 'data', 'brief.js');
  if (fs.existsSync(bf)) {
    const B = load([bf]).brief || {}, DOT = /·\s*[٠-٩0-9]/;
    M.units.forEach(u => { const b = B[u.id]; if (!b) { err.push('brief unit ' + u.id + ' missing'); return; }
      if ((b.t || []).length !== u.topics.length) err.push('brief ' + u.id + ' topics ' + (b.t || []).length + ' != ' + u.topics.length);
      (b.t || []).forEach((x, i) => { const t = u.topics[i]; if (!t) return; const w = 'brief ' + u.id + ' t' + i + ' ';
        if (!x || typeof x.intro !== 'string' || !x.intro.trim()) err.push(w + 'intro'); if (!x || typeof x.key !== 'string' || !x.key.trim()) err.push(w + 'key');
        if (!x || !Array.isArray(x.items) || !x.items.length) { err.push(w + 'items'); return; }
        x.items.forEach((n, j) => { const lv = (n[n.length - 1] || {}).lv || 1;
          if (typeof n[0] !== 'string' || typeof n[1] !== 'string' || typeof n[2] !== 'number') err.push(w + 'item ' + j + ' shape');
          if (![1, 2].includes(lv)) err.push(w + 'item ' + j + ' lv ' + lv); if (j === 0 && lv !== 1) err.push(w + 'first item not level 1');
          [n[2]].concat(typeof n[3] === 'number' ? [n[3]] : []).forEach(p => { if ((p < t.from || p > t.to) && !(t.extra || []).includes(p)) err.push(w + '«' + n[0] + '» p' + p + ' outside ' + t.from + '-' + t.to); });
          if (typeof n[3] === 'number' && n[3] <= n[2]) err.push(w + '«' + n[0] + '» end page ' + n[3] + ' <= ' + n[2]); });
        [x.intro, x.key].concat(x.items.flatMap(n => [n[0], n[1]])).forEach(z => { if (typeof z === 'string' && DOT.test(z)) err.push(w + 'middle dot before digit'); }); });
      (b.tables || []).forEach(cid => { if (!u.comparisons.some(c => c.id === cid)) err.push('brief ' + u.id + ' table ' + cid); }); });
  }
  /* تمارين الترتيب والتوصيل (اختيارية) */
  const exf = path.join(dir, 'data', 'exercises.js');
  if (fs.existsSync(exf)) {
    const E = load([exf]).exercises || [], seen = new Set();
    E.forEach(x => {
      const tag = 'exercise ' + x.id, u = M.units.find(v => v.id === x.unit);
      if (seen.has(x.id)) err.push(tag + ' duplicate id'); seen.add(x.id);
      if (!u) { err.push(tag + ' unit'); return; }
      const idm = /^(u\d+)-(o|m)\d+$/.exec(x.id || '');
      if (!idm || idm[1] !== x.unit || (idm[2] === 'o') !== (x.type === 'order')) err.push(tag + ' id must be <unit>-o<n> for order or <unit>-m<n> for match');
      if (!x.title || !x.prompt) err.push(tag + ' title/prompt');
      const pages = x.pages || [x.page];
      if (!Number.isInteger(x.page) || !pages.every(Number.isInteger)) { err.push(tag + ' page must be an integer'); return; }
      if (!pages.includes(x.page)) err.push(tag + ' page not in pages');
      // extra في الوحدة: صفحات من وحدات أخرى يجوز أن يحيل إليها تمرين جامع (مثل الوحدة السابعة في irshad)
      pages.forEach(p => { if ((p < u.from || p > u.to) && !(u.extra || []).includes(p)) err.push(tag + ' page ' + p + ' outside unit ' + u.from + '-' + u.to); });
      // المحور مطلوب لأن زر «خريطة المحور» يعتمد عليه، والصفحة الرئيسية يجب أن تقع داخله
      const t = u.topics[x.topic];
      if (!Number.isInteger(x.topic) || !t) err.push(tag + ' topic');
      else if ((x.page < t.from || x.page > t.to) && !(t.extra || []).includes(x.page)) err.push(tag + ' page ' + x.page + ' outside topic ' + t.from + '-' + t.to);
      if (x.type === 'order') { if (!Array.isArray(x.items) || x.items.length < 3) err.push(tag + ' needs ≥3 items'); else { if (x.items.some(it => typeof it !== 'string' || !it.trim())) err.push(tag + ' empty item'); if (new Set(x.items).size !== x.items.length) err.push(tag + ' duplicate items'); } }
      else if (x.type === 'match') {
        if (!x.left || !x.right) err.push(tag + ' left/right headings');
        if (!Array.isArray(x.pairs) || x.pairs.length < 3) err.push(tag + ' needs ≥3 pairs');
        else { if (x.pairs.some(pr => pr.length !== 2 || !pr[0] || !pr[1])) err.push(tag + ' malformed pair');
          if (new Set(x.pairs.map(pr => pr[0])).size !== x.pairs.length) err.push(tag + ' duplicate left');
          if (new Set(x.pairs.map(pr => pr[1])).size !== x.pairs.length) err.push(tag + ' duplicate right'); }
      } else err.push(tag + ' type');
    });
    M.exercises = E;
  }
  return { M, err };
}
let bad = 0;
if (process.argv[2]) {
  const { M, err } = checkBook(process.argv[2]); bad += err.length;
  console.log(err.join('\n') || 'OK'); console.log(M.units.map(u => u.id + ': ' + u.topics.length + ' محاور/' + u.comparisons.length + ' مقارنات/' + u.figures.length + ' أعلام' + (M.exercises ? '/' + M.exercises.filter(x => x.unit === u.id).length + ' تمارين' : '')).join('\n'));
} else {
  const L = load([path.join(ROOT, 'data', 'library.js')]).library;
  const ids = new Set(); if (L.books.filter(b => b.legacy).length > 1) { console.log('أكثر من كتاب legacy'); bad++; }
  L.books.forEach(b => {
    if (ids.has(b.id)) { console.log(b.id + ': معرّف مكرر'); bad++; } ids.add(b.id);
    if (b.status !== 'ready') { // كتاب قيد الإعداد: تُفحص صور صفحاته فقط إن وُجد مجلدها
      const pd = path.join(ROOT, b.dir, 'pages'); let note = '';
      if (fs.existsSync(pd)) { const want = (b.pageFiles || []).filter(p => !fs.existsSync(path.join(pd, 'p-' + String(p).padStart(2, '0') + '.webp')));
        if (want.length) { note = '; صور ناقصة: ' + want.join(','); bad++; } else note = '; صور الصفحات: ' + fs.readdirSync(pd).filter(f => f.endsWith('.webp')).length; }
      console.log(b.id + ': قيد الإعداد (لم يُفحص محتواه)' + note); return; }
    const { M, err } = checkBook(path.join(ROOT, b.dir));
    /* data/all.js (الذي يحمّله الموقع) يجب أن يطابق الملفات المفردة */
    const dd = path.join(ROOT, b.dir, 'data'), want = ['course', 'questions', 'notes', 'kinds', 'exercises', 'brief', 'ladders'].map(f => path.join(dd, f + '.js')).filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n;\n');
    if (!fs.existsSync(path.join(dd, 'all.js')) || fs.readFileSync(path.join(dd, 'all.js'), 'utf8') !== want) err.push('data/all.js قديم: شغّل python3 tools/bundle.py');
    if (M.units.length !== b.units) err.push('library units ' + b.units + ' ≠ ' + M.units.length);
    if (M.questions.length !== b.questions) err.push('library questions ' + b.questions + ' ≠ ' + M.questions.length);
    { const miss = p => (M.course.missingPages || []).some(m => p >= m.from && p <= m.to); let have = 0; for (let p = M.course.firstPage || 1; p <= M.course.pageCount; p++) if (!miss(p)) have++;
      if (have !== b.pages) err.push('library pages ' + b.pages + ' ≠ ' + have); }
    if (!!b.exercises !== !!M.exercises) err.push(b.exercises ? 'library exercises: true but no data/exercises.js' : 'data/exercises.js exists but library lacks exercises: true');
    if (M.course.author !== b.author) err.push('library author «' + b.author + '» ≠ «' + M.course.author + '»');
    bad += err.length; console.log(b.id + ': ' + (err.join('; ') || 'OK'));
  });
}
process.exitCode = bad ? 1 : 0;
