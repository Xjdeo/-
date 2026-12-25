/* مسار — محرك الواجهة المشترك بين الكتب.
   قائمة الكتب في data/library.js، ومحتوى كل كتاب في books/<المعرّف>/data/ (course.js وquestions.js وnotes.js)
   ويُحمَّل عند فتح الكتاب. هذا الملف لا يحتوي محتوى علميًّا.
   الحفظ محلي في المتصفح (localStorage): الإعدادات العامة بمفاتيح masar-tarbawi:v1:، وتقدم كل كتاب في مساحة خاصة به. */
(function () {
'use strict';
const LIB = MASAR.library, BOOKS = {}; LIB.books.forEach(b => { BOOKS[b.id] = b; });
const LEGACY = LIB.books.find(b => b.legacy) || LIB.books[0];   // روابط النسخة الأولى (دون معرّف كتاب) تفتح هذا الكتاب
let BOOK = null, C, UNITS, QS, CATS, U, Q, ALL;                  // الكتاب المفتوح وبياناته
/* اسم نص الكتاب في عبارات الموقع: «المذكرة» افتراضًا، أو course.docWord (مثل «الفصل») مع course.docMasc للمذكر */
const DW = () => (C && C.docWord) || 'المذكرة';
const DG = (f, m) => (C && C.docMasc) ? m : f;   // صيغة المؤنث أو المذكر
let EX = [], EXI = {};                                            // تمارين الترتيب والتوصيل للكتاب المفتوح
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
/* أعداد الوحدات بالعربية: «الوحدات السبع»، «ست وحدات» */
const unitsDef = n => ({ 2: 'الوحدتين', 3: 'الثلاث', 4: 'الأربع', 5: 'الخمس', 6: 'الست', 7: 'السبع', 8: 'الثماني', 9: 'التسع', 10: 'العشر' })[n] || AR(n);
const unitsN = n => ({ 2: 'وحدتان', 3: 'ثلاث وحدات', 4: 'أربع وحدات', 5: 'خمس وحدات', 6: 'ست وحدات', 7: 'سبع وحدات', 8: 'ثماني وحدات', 9: 'تسع وحدات', 10: 'عشر وحدات' })[n] || AR(n) + ' وحدة';
const allUnitsLabel = () => UNITS.length === 2 ? 'الوحدتان' : 'الوحدات ' + unitsDef(UNITS.length);
const allUnitsGen = () => UNITS.length === 2 ? 'الوحدتين' : 'الوحدات ' + unitsDef(UNITS.length);
/* ربط بيانات كتاب محمَّل بالمحرك */
function bindData(d) {
  C = d.course; UNITS = d.units; QS = d.questions; CATS = d.categories;
  EX = (d.exercises || []).filter(x => d.units.some(u => u.id === x.unit)); EXI = {}; EX.forEach(x => { EXI[x.id] = x; });
  U = {}; UNITS.forEach(u => { U[u.id] = u; });
  Q = {}; QS.forEach(q => { Q[q.id] = q; });
  UNITS.forEach(u => { u.topics.forEach((t, i) => { t.unitId = u.id; t.idx = i; }); u.comparisons.forEach(c => { c.unitId = u.id; c.key = u.id + ':' + c.id; }); u.figures.forEach(f => { f.unit = u.id; }); });
  /* نطاق «المقرر كاملًا»: يجمع محاور الوحدات ومقارناتها وأعلامها بترتيب نص الكتاب */
  const from = Math.min(...UNITS.map(u => u.from)), to = Math.max(...UNITS.map(u => u.to));
  ALL = { id: 'all', number: '', name: 'المقرر كاملًا', title: DW() + DG(' كاملة: ', ' كاملًا: ') + allUnitsLabel() + ' معًا', isAll: true,
    subject: 'جميع المحاور والمقارنات والأعلام والأسئلة، بترتيب ' + DW() + ' من ص ' + AR(from) + ' إلى ص ' + AR(to), from, to,
    topics: UNITS.flatMap(u => u.topics), comparisons: UNITS.flatMap(u => u.comparisons), figures: UNITS.flatMap(u => u.figures) };
  U.all = ALL;
}
const unitQs = id => id === 'all' ? QS : QS.filter(q => q.unit === id);
const topicQs = t => QS.filter(q => q.unit === t.unitId && q.topic === t.idx);
const scopeName = u => u.isAll ? 'المقرر كاملًا' : u.name;
const LETTERS = ['أ', 'ب', 'ج', 'د'];
const FRAMED = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
const pagesOf = u => u.pagesLabel || (AR(u.from) + '–' + AR(u.to));
const tPages = t => t.label ? t.label : t.from === t.to ? AR(t.from) : AR(t.from) + '–' + AR(t.to);
const qCountLabel = n => n === 0 ? 'لا أسئلة' : n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : AR(n) + ' أسئلة';
const countQ = n => n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : n >= 3 && n <= 10 ? AR(n) + ' أسئلة' : AR(n) + ' سؤالًا';
const qText = t => esc(t).replace(/\*([^*]+)\*/g, '<strong class="neg">$1</strong>');
const nPage = n => typeof n[3] === 'number' ? AR(n[2]) + '–' + AR(n[3]) : AR(n[2]);
/* مستوى العقدة وترقيم المؤلف: كائن اختياري في آخر العقدة {lv:1|2|3, m:'أولًا'} */
const nMeta = n => { const x = n[n.length - 1]; return x && typeof x === 'object' ? x : {}; };
const nLv = n => nMeta(n).lv || 1;
const LV_SYM = ['', '■', '●', '–'];
const nMark = n => { const m = nMeta(n).m; return `<span class="lvm lvm${nLv(n)}${m ? '' : ' sym'}" aria-hidden="${m ? 'false' : 'true'}">${esc(m || LV_SYM[nLv(n)])}</span>`; };
const nParent = (nodes, i) => { const l = nLv(nodes[i]); for (let k = i - 1; k >= 0; k--) if (nLv(nodes[k]) < l) return nodes[k]; return null; };
const tPath = t => t.path ? `<div class="tpath">${esc(t.path)}</div>` : '';
/* نوع المحتوى في الخلاصة (من books/<id>/data/kinds.js): t.kind للمحور المتجانس، وt.nk {عنوان العقدة: النوع} لعقد المستوى الأول في المحور المختلط، وc.kind للجدول */
const KINDS = { def: 'تعريف', div: 'تقسيم', seq: 'مراحل وخطوات', rule: 'مبادئ وشروط', aim: 'أهمية وأهداف', cmp: 'مقارنة' };
const kChip = k => k && KINDS[k] ? `<span class="kchip" data-k="${k}">${KINDS[k]}</span>` : '';
const nKind = (t, n) => t.nk && (nLv(n) === 1) ? t.nk[n[0]] : null;
const tKinds = t => t.kind ? [t.kind] : [...new Set(t.nodes.map(n => nKind(t, n)).filter(Boolean))];
const kLegend = u => { const ks = new Set(); (u.isAll ? UNITS : [u]).forEach(x => { x.topics.forEach(t => sumKinds(t).forEach(k => ks.add(k))); x.comparisons.forEach(c => c.kind && ks.add(c.kind)); });
  return ks.size ? `<div class="klegend" aria-label="دليل ألوان نوع المحتوى"><span class="small">لون الشارة يدل على نوع المحتوى:</span> ${Object.keys(KINDS).filter(k => ks.has(k)).map(kChip).join(' ')}</div>` : ''; };
const nForm = (one, two, few, many) => n => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? AR(n) + ' ' + few : AR(n) + ' ' + many;
const countTopics = nForm('محور واحد', 'محوران', 'محاور', 'محورًا');
const countCmp = nForm('مقارنة واحدة', 'مقارنتان', 'مقارنات', 'مقارنة');
const countFig = nForm('مدخل واحد', 'مدخلان', 'مداخل', 'مدخلًا');
const countMin = nForm('دقيقة واحدة', 'دقيقتان', 'دقائق', 'دقيقة');
const countQo = n => n === 2 ? 'سؤالين' : countQ(n);   // صيغة المجرور والمنصوب
const firstNum = s => { const m = String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/\d+/); return m ? +m[0] : null; };

/* رقم الوحدة في دائرة بدرجة من لون الكتاب (tone): الأولى أغمق والأخيرة أفتح، ولا تنزل درجة عن تباين ٤٫٦ مع الرقم الأبيض */
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
const mixTo = (c, to, k) => c.map((v, i) => Math.round(v + (to[i] - v) * k));
function unitTone(u) {
  const base = hexRgb((BOOK && BOOK.tone) || '#1B2A4A');
  if (u.isAll) return `rgb(${mixTo(base, [0, 0, 0], .45).join(',')})`;
  let top = 0; while (top < .5 && 1.05 / (lum(mixTo(base, [255, 255, 255], top + .02)) + .05) >= 4.6) top += .02;
  const k = UNITS.length > 1 ? UNITS.indexOf(u) / (UNITS.length - 1) : .5, v = -.42 + k * (.42 + top);   // من ‎-٠٫٤٢ (نحو الأسود) إلى أفتح درجة مقروءة
  return `rgb(${(v < 0 ? mixTo(base, [0, 0, 0], -v) : mixTo(base, [255, 255, 255], v)).join(',')})`;
}
const uNum = u => `<span class="un" style="--u:${unitTone(u)}" aria-hidden="true">${AR(u.number)}</span>`;

/* ---------- التخزين ---------- */
const NS_G = 'masar-tarbawi:v1:';                 // الإعدادات العامة، وهي أيضًا مساحة كتاب النسخة الأولى حفاظًا على تقدمه
const GLOBAL_KEYS = ['night', 'skipWelcome', 'lastBook'];
const nsOf = b => b.legacy ? NS_G : NS_G + 'b:' + b.id + ':';
/* هل المفتاح الكامل من بيانات هذا الكتاب؟ (مساحة كتاب النسخة الأولى تشترك في البادئة مع العامة والكتب الأخرى) */
const ownKey = (b, k) => { const ns = nsOf(b); if (!k.startsWith(ns)) return false; if (!b.legacy) return true; const r = k.slice(ns.length); return !r.startsWith('b:') && !GLOBAL_KEYS.includes(r); };
/* إن تعذّر التخزين (تصفح خاص أو إعدادات تمنعه أو امتلاء المساحة) يعمل الموقع بذاكرة مؤقتة لهذه الجلسة فقط */
const MEM = {};
let LS_OK = (() => { try { localStorage.setItem(NS_G + '__t', '1'); localStorage.removeItem(NS_G + '__t'); return true; } catch (e) { return false; } })();
const lsKeys = () => { try { return Object.keys(localStorage); } catch (e) { return []; } };
function mkStore(ns) {
  return {
    ns,
    get(k, d) {
      if ((ns + k) in MEM) { try { return JSON.parse(MEM[ns + k]); } catch (e) { return d; } }
      if (!LS_OK) return d;
      try { const v = localStorage.getItem(ns + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set(k, v) {
      const j = JSON.stringify(v);
      if (LS_OK) { try { localStorage.setItem(ns + k, j); delete MEM[ns + k]; return; } catch (e) { LS_OK = false; } }
      MEM[ns + k] = j;
    },
    del(k) { delete MEM[ns + k]; if (LS_OK) { try { localStorage.removeItem(ns + k); } catch (e) { } } }
  };
}
const G = mkStore(NS_G);                            // إعدادات عامة: الوضع الليلي، تجاوز الترحيب، آخر كتاب
let store = G, NS = NS_G;                           // مساحة الكتاب المفتوح
/* عند تحديث بنك أسئلة كتاب تتغير البدائل وترتيبها، فتُمحى إجاباته المحفوظة القديمة حتى لا تُنسب إلى بدائل أخرى */
const bankResetFor = {};
function migrateBank(b, version) {
  const st = mkStore(nsOf(b)), v = version || 1, had = st.get('qver', null);
  if (had === v) return;
  const old = lsKeys().filter(k => ownKey(b, k) && /^(answers|srs|ps:|exam:)/.test(k.slice(nsOf(b).length)));
  if (had !== null || old.length) bankResetFor[b.id] = old.length > 0;
  try { old.forEach(k => localStorage.removeItem(k)); } catch (e) { }
  Object.keys(MEM).filter(k => ownKey(b, k) && /^(answers|srs|ps:|exam:)/.test(k.slice(nsOf(b).length))).forEach(k => delete MEM[k]);
  st.set('qver', v);
}
let answers = {};                                   // qid -> {c: اختيار, ok: صحيح؟, t: وقت}
let pendingDue = null;                              // طلب «مراجعة اليوم» من المكتبة قبل تحميل الكتاب
let picks = {};                                     // اختيارات مؤقتة قبل التحقق

/* ---------- تحميل الكتب ---------- */
const DATA = {};                                    // بيانات الكتب المحمَّلة
const loading = {};
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error(src)); document.head.appendChild(s); });
}
/* ألحق نوع المحتوى بالمحاور والجداول؛ لا يغيّر عدد المحاور ولا ترتيبها */
function applyKinds(units, K) {
  units.forEach(u => { const k = K[u.id]; if (!k) return;
    u.topics.forEach((t, i) => { const v = k.t && k.t[i]; if (typeof v === 'string') t.kind = v; else if (v) t.nk = v; });
    u.comparisons.forEach(c => { if (k.c && k.c[c.id]) c.kind = k.c[c.id]; }); });
}
/* الخلاصة المختصرة (books/<id>/data/brief.js، لكتاب عليه brief: true في data/library.js): تعرضها صفحة الخلاصة بدل عقد المحور،
   وتبقى العقد الكاملة لخرائط المفاهيم. لكل وحدة t (محور لكل محور: intro وitems [عنوان، نص، صفحة، {lv}] وkey) وtables (معرّفات الجداول المعروضة في الخلاصة) */
function applyBrief(units, B) {
  if (!B) return;
  units.forEach(u => { const b = B[u.id]; if (!b) return;
    u.topics.forEach((t, i) => { if (b.t && b.t[i]) t.brief = b.t[i]; });
    if (b.tables) u.briefTables = b.tables; });
}
/* سلّم المراحل (books/<id>/data/ladders.js، اختياري): يظهر في الخلاصة وحدها، ولا يوضع إلا حيث رسم المصدر التدرج أو نص على التتابع */
function applyLadders(units, L) {
  if (!L) return;
  units.forEach(u => (L[u.id] || []).forEach(x => { const t = u.topics[x.t]; if (t) (t.ladders = t.ladders || []).push(x); }));
}
function loadBook(id) {
  if (DATA[id]) return Promise.resolve(DATA[id]);
  if (loading[id]) return loading[id];
  const b = BOOKS[id];
  ['course', 'units', 'questions', 'categories', 'auditNotes', 'memoRefs', 'bankVersion', 'exercises', 'kinds', 'brief', 'ladders'].forEach(k => { delete MASAR[k]; });
  loading[id] = loadScript(b.dir + 'data/all.js')   // ملفات بيانات الكتاب مجموعة بـ tools/bundle.py
    .then(() => {
      DATA[id] = { course: MASAR.course, units: MASAR.units, questions: MASAR.questions, categories: MASAR.categories,
        auditNotes: MASAR.auditNotes || [], memoRefs: MASAR.memoRefs || [], bankVersion: MASAR.bankVersion || 1, exercises: (b.exercises && MASAR.exercises) || [] };
      applyKinds(MASAR.units, MASAR.kinds || {});
      applyBrief(MASAR.units, b.brief && MASAR.brief);
      applyLadders(MASAR.units, MASAR.ladders);
      return DATA[id];
    })
    .catch(e => { delete loading[id]; throw e; });
  return loading[id];
}
/* افتح كتابًا محمَّلًا: اربط بياناته ومساحة حفظه، وأعد ضبط حالة العرض الخاصة بالكتاب السابق */
function useBook(id) {
  if (BOOK && BOOK.id === id) return;
  const d = DATA[id];
  BOOK = BOOKS[id]; bindData(d);
  migrateBank(BOOK, d.bankVersion);
  NS = nsOf(BOOK); store = mkStore(NS);
  UF = store.get('uf', 'all'); if (UF !== 'all' && !U[UF]) UF = 'all';
  answers = store.get('answers', {}); picks = {};
  mapState = { unit: null, topic: 0, branch: -1 }; cmpState = {}; for (const k in DR) delete DR[k]; for (const k in DRI) delete DRI[k]; figF = { unit: 'all', q: '', sort: 'unit' };
  G.set('lastBook', id);
}
/* ---------- التكرار المتباعد (صناديق ليتنر الخمسة) ----------
   srs: qid -> {box: ١..٥, due: رقم اليوم المحلي}. الصحيح يرفع الصندوق ويؤخر الموعد (١، ٢، ٤، ٨، ١٦ يومًا)،
   والخطأ يعيد السؤال إلى الصندوق الأول فيستحق غدًا. الإجابة قبل موعدها لا ترفع الصندوق (لا تُحسب مراجعةً). */
const SRS_DAYS = [1, 2, 4, 8, 16], SRS_SESSION = 20;
const dayOf = t => { const d = new Date(t); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
/* أسئلة أُجيب عنها قبل وجود الجدولة: تُستنتج من آخر إجابة (الخطأ يستحق غدها، والصواب بعد يومين) */
const srsSeed = a => a.ok ? { box: 2, due: dayOf(a.t) + 2 } : { box: 1, due: dayOf(a.t) + 1 };
const srsEntry = (srs, ans, id) => srs[id] || (ans[id] ? srsSeed(ans[id]) : null);
function srsNext(prev, ok, today) {
  if (!ok) return { box: 1, due: today + SRS_DAYS[0] };
  if (!prev) return { box: 2, due: today + SRS_DAYS[1] };
  if (prev.due > today) return prev;
  const box = Math.min(5, prev.box + 1); return { box, due: today + SRS_DAYS[box - 1] };
}
function dueCount(srs, ans) { const today = dayOf(Date.now()); return Object.keys(ans).filter(id => { const e = srsEntry(srs, ans, id); return e && e.due <= today; }).length; }
/* الأسئلة المستحقة اليوم من قائمة، الأقدم موعدًا ثم الأدنى صندوقًا أولًا */
function dueQs(list) {
  const srs = store.get('srs', {}) || {}, today = dayOf(Date.now());
  return list.map(q => ({ q, e: srsEntry(srs, answers, q.id) })).filter(x => x.e && x.e.due <= today)
    .sort((a, b) => a.e.due - b.e.due || a.e.box - b.e.box).map(x => x.q);
}
function nextDueText(list) {
  const srs = store.get('srs', {}) || {}, today = dayOf(Date.now());
  const ds = list.map(q => srsEntry(srs, answers, q.id)).filter(e => e && e.due > today).map(e => e.due);
  if (!ds.length) return '';
  const d = Math.min.apply(null, ds) - today;
  return d === 1 ? 'غدًا' : d === 2 ? 'بعد يومين' : 'بعد ' + AR(d) + (d <= 10 ? ' أيام' : ' يومًا');
}
function dueLine(list) {
  const answered = list.filter(q => answers[q.id]).length;
  if (!answered) return '';
  const n = dueQs(list).length;
  if (n) return `مستحق للمراجعة اليوم: ${countQ(n)}.`;
  const nx = nextDueText(list);
  return 'لا شيء مستحق للمراجعة اليوم' + (nx ? '، وأقرب موعد ' + nx : '') + '.';
}
/* ملخص تقدم كتاب من الحفظ مباشرة، دون تحميل محتواه (لبطاقات المكتبة) */
function bookProgress(b) {
  const st = mkStore(nsOf(b)), ans = st.get('answers', {}) || {};
  const vals = Object.values(ans);
  const exams = lsKeys().filter(k => ownKey(b, k) && k.slice(nsOf(b).length).startsWith('exam:')).map(k => st.get(k.slice(nsOf(b).length), null))
    .concat(Object.keys(MEM).filter(k => ownKey(b, k) && k.slice(nsOf(b).length).startsWith('exam:')).map(k => { try { return JSON.parse(MEM[k]); } catch (e) { return null; } }));
  return { answered: vals.length, correct: vals.filter(a => a && a.ok).length, last: st.get('last', null),
    due: dueCount(st.get('srs', {}) || {}, ans),
    running: exams.filter(e => e && !e.submitted && e.end > Date.now()).length };
}
function record(q, c) {
  answers = store.get('answers', {});           // أعد القراءة أولًا حتى لا تمحو إجابات سُجلت في تبويب آخر
  const srs = store.get('srs', {}) || {}, ok = c === q.correct;
  srs[q.id] = srsNext(srsEntry(srs, answers, q.id), ok, dayOf(Date.now()));
  store.set('srs', srs);                        // الجدولة أولًا ثم الإجابة، فيجد التبويب الآخر الاثنين معًا حين يصله حدث الإجابة
  answers[q.id] = { c, ok, t: Date.now() }; store.set('answers', answers);
}
/* تبويب آخر غيّر التقدم: حدّث هذا التبويب */
window.addEventListener('storage', ev => {
  if (R.mode === 'library' && (ev.key === null || /answers$/.test(ev.key))) { rerender(); return; }
  if (!BOOK || (ev.key !== NS + 'answers' && ev.key !== null)) return;     // الإجابات فقط؛ تجنبًا لتبادل إعادة الرسم بين التبويبات
  const fresh = store.get('answers', {});
  if (JSON.stringify(fresh) === JSON.stringify(answers)) return;
  answers = fresh;
  const a = document.activeElement;
  if (!a || !(/INPUT|SELECT|TEXTAREA/.test(a.tagName) || a.closest('.lb-wrap'))) rerender();
});

/* ---------- الإحصاءات ---------- */
function statsOf(list) {
  let answered = 0, correct = 0;
  list.forEach(q => { const a = answers[q.id]; if (a) { answered++; if (a.ok) correct++; } });
  return { total: list.length, answered, correct, wrong: answered - correct };
}
const unitStats = id => statsOf(unitQs(id));
const mastered = id => { const s = unitStats(id); return s.answered === s.total && pct(s.correct, s.total) >= 80; };

/* ---------- أيقونات ---------- */
const ICON = {
  home: '<path d="M4 11 12 4l8 7v9H4z M10 20v-5h4v5"/>',
  practice: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>',
  exam: '<path d="M12 8v5l3 2 M9 2h6 M12 5a8 8 0 1 0 0 16 8 8 0 1 0 0-16"/>',
  maps: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4 M6 16v-4h12v4"/>',
  compare: '<rect x="3.5" y="4.5" width="17" height="15" rx="1.5"/><path d="M3.5 9.5h17 M12 4.5v15"/>',
  figures: '<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  summary: '<path d="M6 3h9l4 4v14H6z M15 3v4h4 M9 12h7 M9 16h7"/>',
  prev: '<path d="m9 6 6 6-6 6"/>', next: '<path d="m15 6-6 6 6 6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', shuffle: '<path d="M4 7h3c5 0 5 10 10 10h3 M17 4l3 3-3 3 M4 17h3c1.6 0 2.7-1 3.6-2.4 M17 14l3 3-3 3 M20 7h-3c-1.6 0-2.7 1-3.6 2.4"/>',
  book: '<path d="M4 5.5C6.5 4 9.5 4 12 5.5 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0z M12 5.5V19"/>',
  pin: '<path d="M12 21s-6-5.4-6-10.5a6 6 0 0 1 12 0C18 15.6 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/>',
  retry: '<path d="M4 12a8 8 0 1 0 2.4-5.7 M4 4v4.5h4.5"/>', play: '<path d="M8 5.5v13l10-6.5z"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2 M12 19.5v2 M2.5 12h2 M19.5 12h2 M5.3 5.3l1.4 1.4 M17.3 17.3l1.4 1.4 M5.3 18.7l1.4-1.4 M17.3 6.7l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  order: '<path d="M10 6h10 M10 12h10 M10 18h10 M4 5l1.5-1v4 M3.5 11.2c.4-.8 2.5-.9 2.5.4 0 1-2.5 1.8-2.5 2.4h2.6 M3.6 16.4h2.2l-1.2 1.3c1 0 1.5.5 1.5 1.1 0 1.2-2 1.2-2.6.5"/>',
  match: '<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 6.5 17 17.5 M7 17.5 17 6.5"/>',
  up: '<path d="M12 19V5 M6 11l6-6 6 6"/>', down: '<path d="M12 5v14 M6 13l6 6 6-6"/>',
  print: '<path d="M7 9V3h10v6 M7 17H4v-7h16v7h-3 M7 14h10v7H7z"/>', flag: '<path d="M5 21V4 M5 4h12l-2 4 2 4H5"/>'
};
const ic = (n, cls = 'bic') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const srcBtn = (p, label) => `<button class="sourcebtn has-ic" data-ic="book" onclick="M.source(${p})">${ic('book')}${label || 'راجع الأصل · ص ' + AR(p)}</button>`;

/* ---------- التوجيه ---------- */
/* الروابط: #welcome و#library صفحات عامة؛ وصفحات الكتاب بالصيغة #b/<الكتاب>/<الصفحة>، مثل #b/zahrani/unit-u2-maps.
   روابط النسخة الأولى (#course، #unit-u3-practice…) تبقى صالحة وتفتح كتابها. */
let R = { mode: 'library' };
const SITE_MODES = ['welcome', 'library'];
const BOOK_PAGES = ['course', 'bank', 'mock', 'figures', 'about'];
function parseHash() {
  const h = decodeURIComponent((location.hash || '').replace(/^#/, ''));
  if (!h) return null;
  if (SITE_MODES.includes(h)) return { mode: h };
  let book = LEGACY.id, sub = h;
  const bm = h.match(/^b\/([\w-]+)(?:\/(.*))?$/);
  if (bm) { if (!BOOKS[bm[1]]) return { mode: 'library' }; book = bm[1]; sub = bm[2] || 'course'; }
  else if (!BOOK_PAGES.includes(h) && !/^unit-/.test(h)) return { mode: 'library' };
  const m = sub.match(/^unit-(u\d+|all)(?:-([a-z]+))?$/);
  if (m) return { mode: 'unit', book, unit: m[1], tab: TABS.some(t => t[0] === m[2]) ? m[2] : 'home', legacy: !bm };
  return { mode: BOOK_PAGES.includes(sub) ? sub : 'course', book, legacy: !bm };
}
/* يقبل go('#course') داخل الكتاب المفتوح، أو رابطًا كاملًا */
const full = hash => (SITE_MODES.includes(hash.slice(1)) || hash.startsWith('#b/') || !BOOK) ? hash : '#b/' + BOOK.id + '/' + hash.slice(1);
function go(hash) {
  hash = full(hash);
  if (location.hash === hash) { render(true); return; }
  location.hash = hash;
}
let scopeFocus = false;                             // بعد اختيار وحدة من الشريط يبقى التركيز عليه (لوحة المفاتيح)
window.addEventListener('hashchange', () => { actsOpen = false; render(true); if (scopeFocus) { scopeFocus = false; focusScope(); return; } const m = document.getElementById('main'); if (m) m.focus({ preventScroll: true }); });

const TABS = [
  ['home', 'نظرة على الوحدة', 'home'], ['practice', 'التدريب الموضوعي', 'practice'],
  ['order', 'تمارين الترتيب', 'order'], ['match', 'تمارين التوصيل', 'match'], ['exam', 'الاختبار الشامل', 'exam'],
  ['maps', 'خرائط المفاهيم', 'maps'], ['compare', 'المقارنات', 'compare'], ['figures', 'الأعلام والنظريات', 'figures'],
  ['summary', 'خلاصة الفصل', 'summary']
];
/* أنشطة الوحدة في ثلاث مجموعات بتسلسل المذاكرة: تعلّم ثم تدرّب ثم قِس نفسك؛ و«نظرة على الوحدة» فوقها */
const GROUPS = [
  { label: 'تعلّم', ids: ['maps', 'compare', 'figures', 'summary'] },
  { label: 'تدرّب', ids: ['practice', 'order', 'match'] },
  { label: 'قِس نفسك', ids: ['exam'] }
];
const tabLabel = (u, id) => id === 'home' ? (u.isAll ? 'نظرة على المقرر' : 'نظرة على الوحدة') : id === 'summary' ? (u.isAll ? 'خلاصة المقرر' : 'خلاصة الوحدة') : id === 'exam' && u.isAll ? 'الاختبار الشامل' : TABS.find(t => t[0] === id)[1];
let actsOpen = false;
let UF = 'all';                                     // الوحدة المختارة في تصفية الكتاب: 'all' أو معرّف وحدة؛ تُحفظ في مساحة الكتاب
const scopeU = () => UF === 'all' ? ALL : U[UF];
/* وحدات مثبّتة (المفضلة سابقًا) تظهر أولًا في قائمة التصفية */
const pinnedUnits = () => { const f = store.get('favs', []); return UNITS.filter(u => f.includes(u.id)).concat(UNITS.filter(u => !f.includes(u.id))); };
/* شريط التصفية بالوحدة يظهر في كل صفحات الكتاب التي تتأثر بها */
/* القائمة المنسدلة تتذكّر آخر خيار فتحه الطالب فيها، ويُعلَّم بنقطة «●» في بدايته في كل إعادة رسم.
   المفتاح لكل قائمة: معرّفها أو وسمها، ومعه الوحدة والتبويب الحاليان؛ شريط الوحدة مفتاح واحد في كل الصفحات. */
function selKey(s) {
  const base = s.id || s.getAttribute('aria-label') || s.className || 'select';
  if (s.id === 'scopeSel') return 'scopeSel';
  return base + '|' + (R.unit || 'all') + '|' + (R.tab || R.mode || '');
}
function markRecentSelects() {
  if (!BOOK || !LS_OK) return;
  let rec = {}; try { rec = store.get('recentSel', {}) || {}; } catch (e) { rec = {}; }
  document.querySelectorAll('#main select').forEach(s => {
    const v = rec[selKey(s)];
    if (v === undefined) return;
    [...s.options].forEach(o => {
      if (o.dataset.base === undefined) o.dataset.base = o.textContent;
      o.textContent = o.value === String(v) ? '● ' + o.dataset.base : o.dataset.base;
    });
  });
}
document.addEventListener('change', e => {
  const s = e.target;
  if (!BOOK || !LS_OK || !s || s.tagName !== 'SELECT') return;
  try { const rec = store.get('recentSel', {}) || {}; rec[selKey(s)] = s.value; store.set('recentSel', rec); } catch (err) { }
}, true);
function scopeBar() {
  const favs = store.get('favs', []);
  return `<div class="scopebar"><label for="scopeBtn">الوحدة</label><select id="scopeSel" onchange="M.setScope(this.value)"><option value="all" data-l="كل الوحدات" data-n="الكل" data-c="${unitTone(ALL)}" ${UF === 'all' ? 'selected' : ''}>كل الوحدات</option>${pinnedUnits().map(x => `<option value="${x.id}" data-l="${esc(x.title)}" data-n="${AR(x.number)}" data-c="${unitTone(x)}"${favs.includes(x.id) ? ' data-pin="1"' : ''} ${UF === x.id ? 'selected' : ''}>${favs.includes(x.id) ? '★ ' : ''}${esc(x.name)}: ${esc(x.title)}</option>`).join('')}</select>${UF !== 'all' ? `<button type="button" class="pin-btn" aria-pressed="${favs.includes(UF)}" onclick="M.togglePin()"><span aria-hidden="true">${favs.includes(UF) ? '★' : '☆'}</span> <span class="pin-t">ثبّت الوحدة</span></button><span class="small">${({ bank: 'تُعرض أسئلة هذه الوحدة وحدها', figures: 'تُعرض أعلام هذه الوحدة ونظرياتها وحدها', mock: 'يُبنى الاختبار على أسئلة هذه الوحدة وحدها' })[R.mode] || 'تُعرض أنشطة هذه الوحدة وحدها'}</span>` : ''}</div>`;
}                               // قائمة الأنشطة المطوية على الجوال
const tabsFor = u => TABS.filter(t => t[0] === 'figures' ? u.figures.length : t[0] === 'order' || t[0] === 'match' ? exOf(u.id, t[0]).length : true);

/* ---------- العرض العام ---------- */
let timerHandle = null;
let renderSeq = 0;
function render(scrollTop) {
  const seq = ++renderSeq;
  const parsed = parseHash();
  R = parsed || (G.get('skipWelcome', false) ? { mode: 'library' } : { mode: 'welcome' });
  if (R.book) {
    const b = BOOKS[R.book];
    if (b.status !== 'ready') { R = { mode: 'library', notReady: b.id }; }
    else if (!DATA[R.book]) {
      paintChrome();
      $('#main').innerHTML = `<p class="loading" role="status">جارٍ فتح ${esc(b.title)} — ${esc(b.author)}…</p>`;
      loadBook(R.book).then(() => { if (seq === renderSeq) render(scrollTop); })
        .catch(() => { if (seq === renderSeq) $('#main').innerHTML = `<section class="panel"><h1>تعذّر فتح الكتاب</h1><p>لم تُحمَّل ملفات «${esc(b.title)}». تحقق من الاتصال ثم أعد المحاولة.</p><div class="actions"><button class="primary" onclick="location.reload()">أعد المحاولة</button><button onclick="M.go('#library')">العودة إلى الكتب</button></div></section>`; });
      return;
    }
    else {
      useBook(R.book);
      if (R.legacy) { try { history.replaceState(null, '', full('#' + (R.mode === 'unit' ? 'unit-' + R.unit + '-' + R.tab : R.mode))); } catch (e) { } }
    }
  }
  if (R.book) checkExpiredExams();
  if (R.mode === 'unit' && !U[R.unit]) R = { mode: 'course', book: R.book };
  /* صفحات الأنشطة: الرابط يحدد الوحدة (#unit-u3-… أو #unit-all-…) دون أن يغيّر اختيار صفحات الكتاب؛
     البنك والأعلام والاختبار الشامل: الوحدة التي اختارها الطالب صراحةً من شريطها (المفتاح uf) */
  if (R.mode === 'unit') UF = R.unit;
  else if (R.book) { UF = store.get('uf', 'all'); if (UF !== 'all' && !U[UF]) UF = 'all'; }
  if (R.mode === 'unit') {
    const u = U[R.unit];
    if (!tabsFor(u).some(t => t[0] === R.tab)) R.tab = 'home';
    const lp = store.get('last', null); if (!lp || lp.unit !== R.unit || lp.tab !== R.tab) store.set('last', { unit: R.unit, tab: R.tab });
    const sn = store.get('seen', {}) || {}; if (!sn[R.tab]) { sn[R.tab] = 1; store.set('seen', sn); }   // لإرشاد «ابدأ من هنا»
  }
  paintChrome();
  applySide(sidePref());
  if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
  const V = { welcome: welcomeView, library: libraryView, about: aboutView, course: courseView, bank: bankView, mock: mockView, figures: figuresView, unit: unitView };
  (V[R.mode] || libraryView)();
  if (R.mode !== 'unit') document.querySelectorAll('aside .scopebar').forEach(e => e.remove());
  if (['bank', 'figures', 'mock'].includes(R.mode)) $('#main').insertAdjacentHTML('afterbegin', scopeBar());
  markRecentSelects();
  document.title = R.book ? 'مسار · ' + (R.mode === 'unit' ? scopeName(U[R.unit]) + ' · ' : '') + C.title + ' — ' + BOOK.author : 'مسار · ' + LIB.site.subtitle;
  if (scrollTop) { window.scrollTo({ top: 0 }); }
}
/* القائمة الجانبية: تبقى على الحالة التي يختارها القارئ (مطوية أو ظاهرة) في كل التنقلات حتى يغيّرها بنفسه */
function sidePref() {
  try { return localStorage.getItem('masar-tarbawi:v1:side') === 'collapsed'; } catch (e) { return false; }
}
function setSidePref(collapsed) {
  try { localStorage.setItem('masar-tarbawi:v1:side', collapsed ? 'collapsed' : 'expanded'); } catch (e) { }
}
function applySide(collapsed) {
  const on = !!collapsed && window.innerWidth > 900;
  document.body.classList.toggle('side-collapsed', on);
  const t = $('#sideToggle');
  if (t) t.setAttribute('aria-expanded', String(!on));
}
/* الشريط العلوي: أزرار الكتاب تظهر داخل الكتاب فقط، و«الكتب» ظاهر دائمًا */
function paintChrome() {
  const inBook = !!R.book;
  document.body.classList.toggle('in-book', inBook);
  document.body.classList.toggle('global-mode', R.mode !== 'unit');
  document.body.classList.toggle('on-figures', R.mode === 'figures');
  document.body.classList.toggle('on-home', R.mode === 'unit' && R.tab === 'home');
  document.querySelectorAll('[data-top]').forEach(b => {
    const examTab = R.mode === 'unit' && R.unit === 'all' && R.tab === 'exam';
    const on = (b.dataset.top === R.mode && !(examTab && b.dataset.top === 'unit')) || (b.dataset.top === 'mock' && examTab);
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  const ab = $('#aboutBtn'), abOn = R.mode === 'about' || R.mode === 'welcome';
  ab.classList.toggle('active', abOn); if (abOn) ab.setAttribute('aria-current', 'page'); else ab.removeAttribute('aria-current');
  ab.setAttribute('aria-label', inBook ? 'عن هذا الكتاب' : 'عن الموقع');
  const abl = ab.querySelector('.long'); if (abl) abl.textContent = inBook ? 'عن الكتاب' : 'عن الموقع';
  const due = inBook && DATA[R.book] && BOOK && BOOK.id === R.book ? dueQs(QS).length : 0;
  const dt = $('#dueTop'); if (dt) { dt.hidden = !due; dt.querySelector('.due-n').textContent = AR(due); dt.setAttribute('aria-label', 'مراجعة اليوم: ' + countQ(due)); }
  const tb = $('#dueTab'); if (tb) { tb.querySelector('.due-n').textContent = due ? AR(due) : ''; tb.classList.toggle('has-due', !!due);
    tb.setAttribute('aria-label', due ? 'مراجعة اليوم: ' + countQ(due) : 'مراجعة اليوم: لا شيء مستحق'); }
  const bk = BOOKS[R.book];
  $('#brandSub').textContent = bk ? bk.short : LIB.site.subtitle;
  const bm = $('#brandMark'); bm.hidden = !bk; bm.dataset.m = bk ? bk.mark : '';
  document.querySelector('.brand').setAttribute('aria-label', 'مسار ' + (bk ? bk.short : LIB.site.subtitle) + '، قائمة الكتب');
  if (bk && bk.tone) document.body.style.setProperty('--tone', bk.tone); else document.body.style.removeProperty('--tone');
  $('#chapterBadge').textContent = R.mode === 'unit' && U ? (UF === 'all' ? 'الكل' : 'الوحدة ' + AR(U[UF].number)) : '';
}
function rerender() { const y = window.scrollY; render(false); window.scrollTo({ top: y }); }

const foot = () => `<footer>المرجع: ${esc(C.reference)}، ${esc(C.author)}، ${esc(C.institution)}. ${esc(C.pageNote || 'أرقام الصفحات هي أرقام ' + DW() + DG(' المطبوعة', ' المطبوع') + '، وهي مطابقة لترتيب صفحات ملف PDF.')} المحتوى ملخص تعليمي للمذاكرة، والأسئلة والتعليلات صياغات تعليمية مبنية على ${DW()}، وليست أسئلة رسمية ولا توقعات مؤكدة للاختبار. الصياغات الموسومة «تعليمية» من إعداد الموقع.</footer>`;
const head = (k, title, desc) => `<div class="eyebrow">${k}</div><h1>${title}</h1>${desc ? `<p class="muted">${desc}</p>` : ''}`;

/* ---------- الترحيب والمكتبة وعن الكتاب ---------- */
const ready = () => LIB.books.filter(b => b.status === 'ready');
/* نسبة الكتاب إلى مؤلفه: «لـفلان»، أو «(المؤلف غير مذكور)» إن لم يُذكر */
const byA = (x, tag) => x.anon ? ` (${esc(x.author)})` : `لـ${tag ? `<${tag}>${esc(x.author)}</${tag}>` : esc(x.author)}`;
/* فرع الشعار زخرفة في الصفحة الرئيسية */
const WL_BRANCH = '<svg class="wl-branch" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M7 27 C7 20 16 20 16 16 S25 12 25 5"/><circle cx="7" cy="27" r="3" fill="currentColor" stroke="none"/><circle cx="16" cy="16" r="2.6" fill="currentColor" fill-opacity=".45" stroke="none"/><circle cx="25" cy="5" r="3" fill="var(--paper)"/></svg>';
/* المذكرات المقررة أولًا، ثم الملخصات والفصول والمقالات: تقسيم واحد لصفحتي الواجهة والكتب */
const isMemo = b => /^مذكرة/.test(b.kind || '');
const bookGroups = list => [['مذكرات مقررة', list.filter(isMemo)], ['ملخصات وفصول ومقالات', list.filter(b => !isMemo(b))]].filter(([, l]) => l.length);
/* تابع من حيث توقفت: بطاقة مختصرة لآخر كتاب فتحه الطالب، إن كان جاهزًا */
function resumeCard() {
  const lastId = G.get('lastBook', null), b = lastId && ready().find(x => x.id === lastId);
  if (!b) return '';
  const p = bookProgress(b), go = p.last ? `M.go('#b/${b.id}/unit-${p.last.unit}-${p.last.tab}')` : `M.openBook('${b.id}')`;
  return `<div class="lib-resume" role="group" aria-label="تابع من حيث توقفت">${bookMark(b)}
    <p><span>آخر كتاب فتحته</span><strong>${esc(b.title)}</strong><span>${b.anon ? '' : esc(b.author) + '، '}${p.answered ? `أجبت عن ${AR(Math.min(p.answered, b.questions))} من ${AR(b.questions)}` : 'لم تبدأ أسئلته بعد'}</span></p>
    <button class="primary" onclick="${go}">أكمل</button></div>`;
}
/* ما في كل كتاب، بمجموعات الأنشطة نفسها وأيقوناتها (GROUPS وTABS) */
const WL_ACTS = {
  maps: 'فروع كل محور وشرحها وصفحاتها', compare: 'جداول تفرّق بين المتقارب', figures: 'في الكتب التي تذكر أعلامًا', summary: 'مختصر كل وحدة، قابل للطباعة',
  practice: 'اختيار من متعدد مع تعليل كل إجابة', order: 'خطوات ومراحل ترتبها بنفسك', match: 'تصل كل عنصر بما يقابله',
  exam: 'محاكاة موقوتة لوحدة أو لعدة وحدات', due: 'أسئلة يحين وقت مراجعتها'
};
function welcomeView() {
  const skip = G.get('skipWelcome', false);
  const card = b => { const p = bookProgress(b), n = Math.min(p.answered, b.questions);
    return `<li><button class="wl-book" style="${b.tone ? `--tone:${b.tone}` : ''}" onclick="M.openBook('${b.id}')">${bookMark(b)}
    <span class="wl-info"><span class="wl-title">${esc(b.title)}</span>${/غير مذكور/.test(b.author || '') ? '' : `<span class="wl-author">${esc(b.author)}</span>`}
    <span class="wl-facts">${unitsN(b.units)}، ${countQ(b.questions)}</span>${n ? `<span class="wl-done"><span class="bar b1" aria-hidden="true"><span style="width:${pct(n, b.questions)}%"></span></span><span>أجبت عن ${AR(n)} من ${AR(b.questions)}</span></span>` : ''}</span></button></li>`; };
  const act = (id, label, icon) => `<li><span class="wl-ic">${ic(icon)}</span><span><strong>${label}</strong><span>${WL_ACTS[id]}</span></span></li>`;
  $('#main').innerHTML = `<section class="welcome wl-page">
  <div class="wl-hero">
    <span class="wl-deco" aria-hidden="true">${WL_BRANCH}</span>
    <h1>مرحبًا بك في مسار</h1>
    <p class="wl-lead">رفيقك لمذاكرة مقررات الفصل. لكل كتاب أنشطته المبنية على نصه وحده.</p>
    ${resumeCard()}
  </div>
  ${bookGroups(ready()).map(([title, list]) => `<h2 class="lib-group-h">${title}</h2><ul class="wl-books" aria-label="${title}">${list.map(card).join('')}</ul>`).join('')}
  <h2 class="lib-group-h">ماذا تجد في كل كتاب</h2>
  <div class="wl-groups">${GROUPS.map(g => `<section class="wl-group"><h3>${g.label}</h3><ul>${g.ids.map(id => { const t = TABS.find(x => x[0] === id); return act(id, id === 'summary' ? 'خلاصة الوحدة' : t[1], t[2]); }).join('')}${g.ids.includes('exam') ? act('due', 'مراجعة اليوم', 'retry') : ''}</ul></section>`).join('')}</div>
  <div class="wl-note"><h2>الموقع مساعد للمذاكرة</h2><p>لا يغني عن الكتب المقررة ولا عن توجيهات أساتذة المقررات. الأسئلة صياغات تعليمية مقترحة، والمحاكاة للتدريب وليست نموذجًا رسميًّا للاختبار.</p></div>
  <label class="wl-skip"><input type="checkbox" ${skip ? 'checked' : ''} onchange="M.setSkip(this.checked)">تجاوز هذه الصفحة في الزيارات القادمة، وافتح قائمة الكتب مباشرة</label>
  <p class="small wl-hint">يمكنك العودة إليها من زر «عن الموقع» أعلى صفحة الكتب. يُحفظ اختيار التجاوز في هذا المتصفح.</p>
</section>`;
}

/* علامة الكتاب: حرف على لونه الثابت (mark وtone في data/library.js) */
const bookMark = b => `<span class="bk-mark" style="${b.tone ? `--tone:${b.tone}` : ''}" aria-hidden="true">${esc(b.mark || b.title.slice(0, 1))}</span>`;
function libraryView() {
  const lastId = G.get('lastBook', null);
  const card = b => {
    const isReady = b.status === 'ready', p = isReady ? bookProgress(b) : null, cur = b.id === lastId && isReady;
    const done = p ? pct(Math.min(p.answered, b.questions), b.questions) : 0;
    const meta = [b.kind, b.institution, b.year].filter(Boolean).map(esc).join('، ');
    const facts = [b.code ? 'المقرر ' + esc(b.code) : '', AR(b.pages) + ' صفحة', isReady ? unitsN(b.units) : '', isReady ? countQ(b.questions) : ''].filter(Boolean).join('، ');
    return `<li class="book-card ${isReady ? '' : 'is-soon'} ${cur ? 'is-current' : ''}" style="${b.tone ? `--tone:${b.tone}` : ''}">
    <div class="book-spine" aria-hidden="true"></div>
    <div class="book-body">
      ${bookMark(b)}<h2><span class="book-title">${esc(b.title)}</span>${b.author && !/غير مذكور/.test(b.author) ? `<span class="book-author">${esc(b.author)}</span>` : ''}</h2>
      <p class="book-meta">${meta}</p>
      <p class="book-facts">${facts}</p>
      ${isReady && b.draft ? `<details class="book-review"><summary><span class="book-badge">مدقق</span> تفاصيل المراجعة</summary><p>${esc(b.draft)}</p></details>` : ''}
      ${isReady ? `<div class="book-progress"><div class="bar b1" role="img" aria-label="أجبت عن ${AR(p.answered)} من ${AR(b.questions)} سؤالًا"><span style="width:${done}%"></span></div>
        <span class="small">${p.answered ? `أجبت عن ${AR(Math.min(p.answered, b.questions))} من ${AR(b.questions)}، صحيحة ${AR(p.correct)}` : 'لم تبدأ بعد'}</span></div>
        ${p.answered ? `<p class="small book-due">${p.due ? `مستحق للمراجعة اليوم: ${countQ(p.due)}.` : 'لا مراجعة مستحقة اليوم.'}</p>` : ''}
        ${p.running ? `<p class="book-alert" role="status">محاولة اختبار جارية في هذا الكتاب.</p>` : ''}
        <div class="actions"><button class="primary" onclick="M.openBook('${b.id}')">${p.answered ? 'ادخل الكتاب' : 'ابدأ هذا الكتاب'}</button>
        ${p.due ? `<button class="row-link" onclick="M.reviewDue('${b.id}')">مراجعة اليوم (${AR(p.due)})</button>` : ''}
        ${p.last ? `<button class="row-link" onclick="M.go('#b/${b.id}/unit-${p.last.unit}-${p.last.tab}')">تابع من آخر موضع</button>` : ''}</div>`
      : `<p class="book-alert">${esc(b.note || 'قيد الإعداد: تُبنى أنشطته من نص الكتاب ثم تُراجع، ويُفتح هنا حين تكتمل.')}</p>`}
    </div></li>`;
  };
  const notReady = R.notReady && BOOKS[R.notReady];
  const resumeHtml = resumeCard();
  const groupsHtml = bookGroups(LIB.books)
    .map(([title, list]) => `<h2 class="lib-group-h">${title}</h2><ol class="books" aria-label="${title}">${list.map(card).join('')}</ol>`).join('');
  $('#main').innerHTML = `<section class="course-hero library-hero">
    <h1>اختر الكتاب الذي تذاكره</h1>
    ${resumeHtml || '<p>لكل كتاب وحداته وأسئلته ومحاكاة اختباره، ويُحفظ تقدمك في كل كتاب على حدة.</p>'}
  </section>
  ${notReady ? `<div class="banner" role="status"><p><strong>«${esc(notReady.title)}» ${byA(notReady)} لم يُفتح بعد.</strong> أنشطته قيد الإعداد.</p></div>` : ''}
  ${LS_OK ? '' : `<div class="banner" role="status"><p><strong>المتصفح لا يسمح بحفظ البيانات</strong> (تصفح خاص أو إعدادات خصوصية). الموقع يعمل، لكن تقدمك يضيع عند إغلاق الصفحة أو إعادة تحميلها.</p></div>`}
  ${groupsHtml}
  <footer>${esc(LIB.site.footer)}</footer>`;
  renderAside();
}
function aboutView() {
  const cov = UNITS.map(u => { const n = unitQs(u.id).length; const covered = new Set(unitQs(u.id).map(q => q.topic)).size;
    return `<tr><td><span class="un-cell">${uNum(u)}<span><strong>${u.name}</strong><br><span class="small">${esc(u.title)}</span></span></span></td><td>${pagesOf(u)}</td><td>${AR(u.topics.length)}</td><td>${AR(covered)} من ${AR(u.topics.length)}</td><td>${AR(n)}</td><td><span class="status-ok">${esc(C.status || 'مدقق')}</span></td></tr>`; }).join('');
  $('#main').innerHTML = `<section class="welcome">
  <div class="wl-eyebrow">مسار · ${esc(C.title)}${C.code ? ' (' + esc(C.code) + ')' : ''}</div>
  <h1>عن هذا الكتاب في مسار</h1>
  <p class="wl-lead">أنشطة هذا الكتاب تغطي ${esc(C.scope)} في ${unitsN(UNITS.length)} تعليمية.</p>
  <p class="wl-src">بالاعتماد على <strong>${esc(C.reference)}</strong> ${byA(C, 'strong')}، ${esc(C.institution)}.</p>
  <div class="wl-actions"><button class="primary" onclick="M.go('#course')">صفحة الكتاب</button><button onclick="M.go('#library')">كل الكتب</button><button onclick="M.go('#welcome')">عن الموقع</button></div>
</section>
  <section class="panel"><h2>كيف تُحسب المؤشرات؟</h2>
   <p><strong>الإنجاز</strong>: نسبة الأسئلة التي أجبت عنها مرة واحدة على الأقل في التدريب الموضوعي أو بنك الأسئلة. فتح الوحدة أو قراءة خرائطها لا يُحسب إنجازًا.</p>
   <p><strong>الدقة</strong>: نسبة الإجابات الصحيحة من الأسئلة المجاب عنها، بحسب <em>آخر</em> إجابة لكل سؤال.</p>
   <p><strong>الوحدة المتقنة</strong>: أُجيب عن جميع أسئلتها، وكانت ٨٠٪ منها فأكثر صحيحة.</p>
   <p>نتائج المحاكاة والاختبار الشامل تُحفظ في سجل محاولات مستقل، ولا تغيّر مؤشرات التدريب.</p></section>
  <section class="panel"><h2>حفظ التقدم</h2>
   <p>يُحفظ تقدمك وإجاباتك وآخر موضع ومحاولات الاختبار في <strong>هذا المتصفح فقط</strong>، ولكل كتاب حفظه المستقل، ولا تتزامن بين الأجهزة أو المتصفحات. لا يلزم تسجيل دخول. مسح بيانات المتصفح يمحو التقدم.</p>
   <div id="resetBox" class="actions"><button onclick="M.askReset()">${ic('retry')} مسح تقدمي في هذا الكتاب</button></div></section>
  <section class="panel"><h2>بنك الأسئلة</h2>
   <p>يضم بنك هذا الكتاب ${countQ(QS.length)} اختيار من متعدد (أربعة بدائل وإجابة صحيحة واحدة)، انتُقيت لقياس التعريفات الأساسية وشروط المفاهيم والفروق التي يسهل الخلط بينها. لكل سؤال تعليل يبين سبب صحة الإجابة، وسبب استبعاد أقرب بديل، وإحالة إلى الصفحة. التفاصيل الدقيقة الأخرى في الخرائط والمقارنات والخلاصات.</p>
   <p class="small">لا تمثّل الأسئلة ولا توزيعها ولا صعوبتها الاختبار الرسمي؛ لا يوجد دليل على ذلك.</p></section>
  <section class="panel"><h2>سجل التغطية</h2>
   <p class="small">${esc(C.unitNote)} حالة «مدقق»: راجع المحتوى والأسئلة ثلاثة مراجعين مستقلين من نماذج الذكاء الاصطناعي على صور صفحات ${DW()}${DG(' الأصلية', ' الأصلي')}، ولم يراجعها صاحب الموقع مراجعة نهائية بعد. فإن وجدت ما يخالف ${DW()} ف${DW()}${DG(' هي', ' هو')} المرجع.</p>
   <div class="scroll"><table class="cov"><thead><tr><th scope="col">الوحدة</th><th scope="col">الصفحات</th><th scope="col">المحاور</th><th scope="col">محاور ممثلة في البنك</th><th scope="col">الأسئلة</th><th scope="col">الحالة</th></tr></thead><tbody>${cov}</tbody></table></div>
   <p class="tbl-note">${esc(C.outsideNote)}</p></section>
  <section class="panel"><h2>ملاحظات التدقيق على نص ${DW()}</h2>
   <p class="small">مواضع نُقلت كما وردت دون تصحيح أو استكمال بالتخمين؛ يُستحسن مراجعتها مع أستاذ المقرر.</p>
   <ul class="issues">${DATA[BOOK.id].auditNotes.map(n => `<li>${n}</li>`).join('')}</ul></section>
  ${DATA[BOOK.id].memoRefs.length === 0 ? '' : `<section class="panel"><h2>مراجع ${DW()}</h2>
   <p class="small">${esc(C.refsNote)} الإحالات بين الأقواس في المحتوى هي نسبة ${DW()} القول إلى هذه المراجع.</p>
   <ul class="issues">${DATA[BOOK.id].memoRefs.map(r => `<li>${esc(r)}</li>`).join('')}</ul>${C.refsPage ? srcBtn(C.refsPage) : ''}</section>`}${foot()}`;
}

/* ---------- صفحة المقرر ---------- */
function courseView() {
  const all = statsOf(QS);
  const last = store.get('last', null);
  const lastOk = !!(last && U[last.unit] && TABS.some(t => t[0] === last.tab));
  const favs = store.get('favs', []);
  const active = activeExams();
  const rows = UNITS.map(u => { const s = unitStats(u.id); return { u, s, done: pct(s.answered, s.total), acc: pct(s.correct, s.answered) }; });
  const masteredN = UNITS.filter(u => mastered(u.id)).length;
  const SP = startSteps(all);
  $('#main').innerHTML = `
  <section class="course-hero">
    <div class="ch-title">${bookMark(BOOKS[BOOK.id])}<div><h1>${esc(C.title)}</h1><p class="ch-author">${C.anon ? 'المؤلف غير مذكور' : esc(C.author)}${C.code ? '، المقرر ' + esc(C.code) : ''}</p></div>
      <button class="row-link" onclick="M.go('#library')">تغيير الكتاب</button></div>
    <p class="course-meta">${unitsN(UNITS.length)}، ${AR(ALL.topics.length)} محورًا، ${AR(ALL.comparisons.length)} مقارنة، ${AR(all.total)} سؤالًا، الصفحات ${pagesOf(ALL)}</p>
    <div class="actions">
      ${lastOk ? `<button class="primary" onclick="M.go('#unit-${last.unit}-${last.tab}')">تابع من حيث توقفت</button>` : `<button class="primary" onclick="${SP.cur < 0 ? "M.go('#mock')" : SP.steps[SP.cur].go}">${SP.cur < 0 ? 'أعد الاختبار الشامل' : 'ابدأ الخطوة التالية'}</button>`}
      <span class="bank-cta"><button onclick="M.go('#bank')">بنك الأسئلة</button><span class="bank-hint">صفِّ بالنوع، أو اعرض الأسئلة بإجاباتها</span></span>
    </div>
    ${lastOk ? `<p class="resume">آخر نشاط: ${esc(tabLabel(U[last.unit], last.tab))} — ${esc(U[last.unit].isAll ? 'المقرر كاملًا' : U[last.unit].name)}</p>` : ''}
    ${all.answered ? `<p class="overall">أجبت عن ${AR(all.answered)} من ${AR(all.total)} سؤالًا في المقرر.</p>` : ''}
  </section>
  ${LS_OK ? '' : `<div class="banner" role="status"><p><strong>المتصفح لا يسمح بحفظ البيانات</strong> (تصفح خاص أو إعدادات خصوصية). الموقع يعمل، لكن تقدمك ومحاولاتك تضيع عند إغلاق الصفحة أو إعادة تحميلها.</p></div>`}
  ${bankResetFor[BOOK.id] ? `<div class="banner" role="status"><p><strong>حُدّث بنك الأسئلة بعد مراجعة شاملة.</strong> أُعيد ضبط إجابات التدريب والمحاولات الجارية لأن البدائل تغيّرت؛ أما المفضلة وسجل نتائج الاختبارات السابقة فباقية.</p><button onclick="this.parentElement.remove()">حسنًا</button></div>` : ''}
  ${startPath(SP)}
  ${active.map(e => `<div class="banner" role="status"><p><strong>محاولة اختبار جارية:</strong> ${e.scope === 'all' ? 'الاختبار الشامل' : 'الاختبار الشامل · ' + U[e.scope].name} — متبقٍ ${fmtTime(e.end - Date.now())}. الوقت يستمر حتى لو غادرت الصفحة.</p><button class="primary" onclick="M.go('${e.scope === 'all' ? '#mock' : '#unit-' + e.scope + '-exam'}')">تابع الاختبار</button></div>`).join('')}
  <section class="dash" aria-labelledby="dashTitle">
    <div class="dash-head"><div><h2 id="dashTitle">لوحة التقدم</h2><p class="small" style="margin:0">تُحسب من إجاباتك الفعلية في التدريب وبنك الأسئلة. <button class="row-link small" onclick="M.go('#about')">معنى المؤشرات</button></p></div></div>
    <div class="kpis">
      <div class="kpi"><span class="k-label">إنجاز المقرر</span><span class="k-val">${AR(pct(all.answered, all.total))}٪</span><span class="k-sub">أسئلة أُجيب عنها</span></div>
      <div class="kpi gold"><span class="k-label">دقة الإجابات</span><span class="k-val">${all.answered ? AR(pct(all.correct, all.answered)) + '٪' : '—'}</span><span class="k-sub">${AR(all.correct)} صحيحة من ${AR(all.answered)}</span></div>
      <div class="kpi"><span class="k-label">الأسئلة المجاب عنها</span><span class="k-val">${AR(all.answered)}</span><span class="k-sub">من ${AR(all.total)} سؤالًا</span></div>
      <div class="kpi"><span class="k-label">وحدات متقنة</span><span class="k-val">${AR(masteredN)}</span><span class="k-sub">من ${AR(UNITS.length)} (٨٠٪ فأكثر)</span></div>
    </div>
    <div class="dash-cols">
      <div class="dash-box"><h3>الإنجاز والدقة لكل وحدة</h3>
        <div class="legend"><span><i class="l1"></i>الإنجاز</span><span><i class="l2"></i>الدقة</span></div>
        <ul class="bars">${rows.map(r => `<li><span class="bl">الوحدة ${AR(r.u.number)}</span><div class="track" role="img" aria-label="الوحدة ${AR(r.u.number)}: الإنجاز ${AR(r.done)}٪، الدقة ${r.s.answered ? AR(r.acc) + '٪' : 'لا إجابات بعد'}">
          <div class="bar b1"><span style="width:${r.done}%"></span></div><div class="bar b2"><span style="width:${r.s.answered ? r.acc : 0}%"></span></div>
          <span class="bv">إنجاز ${AR(r.done)}٪، دقة ${r.s.answered ? AR(r.acc) + '٪' : '—'}</span></div></li>`).join('')}</ul>
      </div>
      <div class="dash-box"><h3>الوحدات المثبّتة</h3>
        <p class="small" style="margin:0">${favs.filter(id => U[id]).length ? favs.filter(id => U[id]).map(id => '★ ' + U[id].name).join('، ') + '. تظهر أولًا في شريط «الوحدة».' : 'لا وحدات مثبّتة. اختر وحدة من شريط «الوحدة» داخل الأنشطة ثم اضغط «ثبّت الوحدة» لتظهر أولًا فيه.'}</p>
        <h3 style="margin-top:14px">إرشاد</h3>
        <p class="small" style="margin:0">${guidance(rows)}</p>
        ${EX.length ? drillDash() : ''}
      </div>
    </div>
  </section>
  <div class="note unit-note">${esc(C.unitNote)}</div>${foot()}`;
  renderAside();
}
/* «ابدأ من هنا»: مسار ثابت من أربع خطوات، تُعلَّم المنجزة منها والخطوة التالية بحسب تقدم الطالب */
function startSteps(all) {
  const seen = store.get('seen', {}) || {}, hist = store.get('hist:all', []) || [];
  const tabs = tabsFor(ALL).map(t => t[0]), drills = ['order', 'match'].filter(id => tabs.includes(id));
  const b = (go, label) => `<button onclick="${go}">${esc(label)}</button>`;
  const practiceGo = `M.startPractice('all', ${all.answered === all.total ? 'true' : 'false'})`;
  const steps = [
    { t: 'اقرأ خلاصة المقرر', d: 'صورة عامة عن الوحدات قبل التفاصيل.', done: !!seen.summary, go: "M.go('#unit-all-summary')",
      btns: b("M.go('#unit-all-summary')", tabLabel(ALL, 'summary')) },
    { t: 'افهم المفاهيم وعلاقاتها', d: 'الخرائط تربط المحاور بفروعها، والمقارنات تميّز المتشابه.', done: !!(seen.maps || seen.compare), go: "M.go('#unit-all-maps')",
      btns: b("M.go('#unit-all-maps')", 'خرائط المفاهيم') + b("M.go('#unit-all-compare')", 'المقارنات') + (tabs.includes('figures') ? b("M.go('#figures')", 'الأعلام والنظريات') : '') },
    { t: 'تدرّب وصحّح أخطاءك', d: all.answered ? `أجبت عن ${AR(all.answered)} من ${AR(all.total)} سؤالًا، والأسئلة الخاطئة تعود إليك في المراجعة.` : 'أسئلة على المقرر كله، مع تعليل كل إجابة من نص ' + DW() + '.',
      done: all.total > 0 && all.answered === all.total, go: practiceGo,
      btns: b(practiceGo, 'التدريب الموضوعي') + drills.map(id => b(`M.go('#unit-all-${id}')`, tabLabel(ALL, id))).join('') },
    { t: 'قِس نفسك', d: hist.length ? `آخر نتيجة في الاختبار الشامل: ${AR(hist[0].s)} من ${AR(hist[0].t)}.` : 'اختبار بوقت محدد، لا يظهر تصحيحه إلا بعد التسليم.', done: hist.length > 0, go: "M.go('#mock')",
      btns: b("M.go('#mock')", 'الاختبار الشامل') }
  ];
  return { steps, cur: steps.findIndex(s => !s.done) };
}
function startPath(SP) {
  const { steps, cur } = SP;
  return `<section class="start-path" aria-labelledby="startTitle">
    <h2 id="startTitle">ابدأ من هنا</h2>
    <p class="small sp-intro">${cur < 0 ? 'أنهيت الخطوات الأربع. أعد الاختبار الشامل بعد مراجعة أخطائك.' : 'مسار مقترح للمذاكرة في أربع خطوات، وتظهر عليه الخطوة التي وصلت إليها.'}</p>
    <ol class="sp-steps">${steps.map((s, i) => `<li class="${s.done ? 'done' : i === cur ? 'current' : ''}"${i === cur ? ' aria-current="step"' : ''}>
      <span class="sp-num" aria-hidden="true">${s.done ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : AR(i + 1)}</span>
      <div class="sp-body"><h3>${s.t}${s.done ? ' <span class="sp-tag">تمّت</span>' : i === cur ? ' <span class="sp-tag now">خطوتك التالية</span>' : ''}</h3>
      <p class="small">${s.d}</p><div class="sp-btns">${s.btns}</div></div></li>`).join('')}</ol>
  </section>`;
}
function guidance(rows) {
  const untouched = rows.filter(r => !r.s.answered);
  const weak = rows.filter(r => r.s.answered && r.acc < 70);
  if (!rows.some(r => r.s.answered)) return 'ابدأ بالخرائط، ثم تدرّب على أسئلة المقرر. المؤشرات تتحدث بعد أول إجابة.';
  if (weak.length) return 'في المقرر أجزاء دقتك فيها أقل من ٧٠٪، وتظهر في أعمدة لوحة التقدم؛ راجع خرائطها ثم أعد أخطاءها.';
  if (untouched.length) return 'لم تبدأ بعد بعض أجزاء المقرر؛ تظهر في أعمدة لوحة التقدم بصفر إنجاز.';
  return 'أجبت عن أسئلة المقرر كلها. جرّب الاختبار الشامل، ثم راجع أخطاءه.';
}

/* ---------- الشريط الجانبي للوحدة ---------- */
function renderAside() {
  if (R.mode !== 'unit') { $('#chapterContext').innerHTML = ''; $('#nav').innerHTML = ''; return; }
  const u = scopeU(), s = unitStats(u.id);
  $('#chapterContext').innerHTML = `<button class="back-link" onclick="M.go('#course')">لوحة المقرر</button>${bookMark(BOOKS[BOOK.id])}<strong>${esc(BOOKS[BOOK.id].short)}</strong><span class="ctx-name">المقرر كاملًا، ص ${pagesOf(ALL)}</span>`;
  const vis = tabsFor(u), has = id => vis.some(t => t[0] === id);
  const btn = t => `<button class="${R.tab === t[0] ? 'active' : ''}" ${R.tab === t[0] ? 'aria-current="page"' : ''} onclick="M.go('#unit-${u.id}-${t[0]}')"><span class="nav-glyph" aria-hidden="true">${ic(t[2], '')}</span>${tabLabel(u, t[0])}</button>`;
  $('#nav').classList.toggle('open', actsOpen);
  $('#nav').innerHTML = `<button type="button" class="acts-toggle" aria-expanded="${actsOpen}" aria-controls="navGroups" onclick="M.toggleActs()"><span class="acts-cur">${ic(TABS.find(t => t[0] === R.tab)[2], '')}${tabLabel(u, R.tab)}</span><span class="acts-more">الأنشطة <span aria-hidden="true">▾</span></span></button>
    <div class="navgroups" id="navGroups">${btn(TABS[0])}${GROUPS.map((g, gi) => { const ids = g.ids.filter(has); return ids.length ? `<div class="navgroup" role="group" aria-labelledby="ng-${gi}"><p class="navgroup-l" id="ng-${gi}">${g.label}</p>${ids.map(id => btn(TABS.find(t => t[0] === id))).join('')}</div>` : ''; }).join('')}</div>`;
  $('#progressText').textContent = AR(s.correct) + ' من ' + AR(s.total) + ' إجابة صحيحة' + (u.isAll ? ' في المقرر' : '');
  $('#progress').value = pct(s.correct, s.total);
  if (!LS_OK) { const pn = document.querySelector('.progressbox p'); if (pn) pn.textContent = 'المتصفح لا يسمح بالحفظ: يضيع التقدم عند إغلاق الصفحة.'; }
  const pl = document.getElementById('progressLabel'); if (pl) pl.textContent = u.isAll ? 'تقدمك في المقرر كله' : 'تقدمك في هذه الوحدة';
}

/* ---------- صفحة الوحدة ---------- */
function unitView() {
  const u = scopeU();
  ({ home: unitHome, practice: unitPractice, order: drillsView, match: drillsView, exam: unitExam, maps: mapsView, compare: compareView, figures: unitFigures, summary: summaryView })[R.tab](u);
  renderAside();
  placeScope();
}
/* على الشاشة الضيقة يدخل اختيار الوحدة في الشريط المختصر مع النشاط والتقدم؛ وعلى الواسعة يبقى أعلى المحتوى */
const NARROW = window.matchMedia('(max-width:900px)');
function placeScope() {
  const had = !!document.activeElement.closest('.scopebar');
  document.querySelectorAll('.scopebar').forEach(e => e.remove());
  if (R.mode !== 'unit') return;
  if (NARROW.matches) $('#nav').insertAdjacentHTML('afterend', scopeBar());
  else $('#main').insertAdjacentHTML('afterbegin', scopeBar());
  if (had) focusScope();
}
NARROW.addEventListener('change', () => { if (R && R.mode === 'unit') placeScope(); });
function unitHome(u) {
  if (u.isAll) return allHome();
  const s = unitStats(u.id), n = s.total;
  const label = !s.answered ? 'ابدأ التدريب' : s.answered < n ? 'تابع التدريب' : 'أعد التدريب';
  const status = !s.answered ? `لم تبدأ بعد. أمامك ${AR(n)} أسئلة في هذه الوحدة.`
    : `أجبت عن ${AR(s.answered)} من ${AR(n)}، منها ${AR(s.correct)} صحيحة${s.wrong ? ' و' + AR(s.wrong) + ' خاطئة' : ''}.`;
  const ex = store.get('exam:' + u.id, null);
  $('#main').innerHTML = `<section class="hero"><div class="eyebrow">${uNum(u)}${u.name} · ص ${pagesOf(u)}</div><h1>${esc(u.title)}</h1>
  <p>${esc(u.subject)}.</p>
  <div class="actions"><button class="primary has-ic" data-ic="play" onclick="M.startPractice('${u.id}', ${s.answered === n ? 'true' : 'false'})">${ic('play')}${label}</button><button onclick="M.go('#unit-${u.id}-exam')">الاختبار الشامل</button></div>
  <p class="resume">${status}</p></section>
  ${u.note ? `<div class="note">${esc(u.note)}</div>` : ''}
  ${actMap(u)}
    ${u.figures.length ? '' : '<p class="small">لا ترد في هذه الوحدة أعلام أو نظريات، لذلك لا يظهر تبويبها. انظر الصفحة العامة للأعلام والنظريات.</p>'}
  <section class="panel"><h2>محاور الوحدة</h2><ol style="margin:0;padding-inline-start:1.3em">${u.topics.map((t, i) => `<li style="margin:.25em 0"><button class="row-link" onclick="M.openMap('${u.id}',${i})">${esc(t.title)}</button> <span class="small">(${qCountLabel(unitQs(u.id).filter(q => q.topic === i).length)}، ص ${tPages(t)})</span></li>`).join('')}</ol></section>
  <p class="small">الاختبار الشامل لهذه الوحدة: ${countQ(n)} في ${countMin(n)} (دقيقة لكل سؤال)، تُسحب جميع أسئلة الوحدة بترتيب عشوائي، ولا يظهر التصحيح إلا بعد التسليم.</p>${foot()}`;
}

/* خريطة أنشطة الوحدة (أو المقرر كاملًا) بالمجموعات نفسها التي في الشريط الجانبي، مع عدد كل نشاط وتقدمك فيه */
function actMap(u) {
  const list = unitQs(u.id), s = statsOf(list), due = dueQs(list).length, res = drResults(), vis = tabsFor(u);
  const ex = !u.isAll && store.get('exam:' + u.id, null);
  const drMeta = k => { const l = exOf(u.id, k), d = l.filter(e => res[e.id]).length; return exN(l.length) + (d ? '، حللت منها ' + AR(d) : '، لم تحل شيئًا بعد'); };
  const meta = {
    maps: countTopics(u.topics.length),
    compare: countCmp(u.comparisons.length),
    figures: countFig(u.figures.length),
    summary: u.isAll ? 'خلاصات الوحدات متتابعة' : 'مراجعة قبل الاختبار',
    practice: `أجبت عن ${AR(s.answered)} من ${countQ(s.total)}`,
    order: drMeta('order'), match: drMeta('match'),
    exam: u.isAll ? 'تختار الوحدات وعدد الأسئلة' : ex && !ex.submitted && ex.end > Date.now() ? 'محاولة جارية' : `${countQ(list.length)} في ${countMin(list.length)}`
  };
  return `<section class="panel actmap" aria-labelledby="amT"><h2 id="amT">أنشطة ${u.isAll ? 'المقرر' : 'الوحدة'}</h2>
    <div class="actions" style="margin-top:0">
      <button class="has-ic" data-ic="retry" ${due ? '' : 'disabled'} onclick="M.practiceDue('${u.id}')">${ic('retry')}مراجعة اليوم${u.isAll ? '' : ' في الوحدة'}${due ? ' (' + AR(due) + ')' : ''}</button>
      <button class="has-ic" data-ic="retry" ${s.wrong ? '' : 'disabled'} onclick="M.practiceWrong('${u.id}')">${ic('retry')}راجع أخطاءك${s.wrong ? ' (' + AR(s.wrong) + ')' : ''}</button></div>
    ${dueLine(list) ? `<p class="small" style="margin:-4px 0 14px">${dueLine(list)} ${SRS_NOTE}</p>` : ''}
    <div class="am-groups">${GROUPS.map(g => { const ids = g.ids.filter(id => vis.some(t => t[0] === id)); return ids.length ? `<div class="am-group"><h3>${g.label}</h3>${ids.map(id => { const t = TABS.find(x => x[0] === id);
      return `<button class="am-item" onclick="M.go('#unit-${u.id}-${id}')"><span class="am-ic" aria-hidden="true">${ic(t[2], '')}</span><span class="am-txt"><span class="am-l">${tabLabel(u, id)}</span><span class="am-m">${meta[id]}</span></span></button>`; }).join('')}</div>` : ''; }).join('')}</div></section>`;
}
const SRS_NOTE = 'تعود الأسئلة التي أخطأت فيها غدًا، وما أصبت فيه يتأخر موعده (٢ ثم ٤ ثم ٨ ثم ١٦ يومًا) بشرط أن تصيب عند حلول موعده.';
function allHome() {
  if (pendingDue === BOOK.id) { pendingDue = null; M.practiceDue('all'); return; }
  const u = ALL, s = unitStats('all'), n = s.total;
  const label = !s.answered ? 'ابدأ التدريب' : s.answered < n ? 'تابع التدريب' : 'أعد التدريب';
  const ex = store.get('exam:all', null);
  $('#main').innerHTML = `<section class="hero"><div class="eyebrow">المقرر كاملًا · ص ${pagesOf(u)}</div><h1>${DW()}${DG(' كلها', ' كله')} في مكان واحد</h1>
  <p>هذا النطاق يعرض أنشطة ${allUnitsGen()} متصلة بترتيب ${DW()}: ${AR(u.topics.length)} محورًا، و${AR(u.comparisons.length)} مقارنة، و${AR(u.figures.length)} مدخلًا للأعلام، و${AR(n)} سؤالًا.</p>
  <div class="actions"><button class="primary has-ic" data-ic="play" onclick="M.startPractice('all', ${s.answered === n ? 'true' : 'false'})">${ic('play')}${label}</button><button onclick="M.go('#mock')">${ex && !ex.submitted ? 'تابع الاختبار الشامل' : 'الاختبار الشامل'}</button></div>
  <p class="resume">${!s.answered ? 'لم تبدأ بعد.' : `أجبت عن ${AR(s.answered)} من ${AR(n)}، منها ${AR(s.correct)} صحيحة${s.wrong ? ' و' + AR(s.wrong) + ' خاطئة' : ''}.`} التقدم هنا هو تقدمك نفسه في الوحدات؛ السؤال الواحد يُحسب مرة واحدة أينما أجبت عنه.</p></section>
  ${actMap(u)}
  <section class="panel"><h2>الوحدات في هذا النطاق</h2><ol class="un-list">${UNITS.map(x => { const st = unitStats(x.id); return `<li>${uNum(x)}<span><button class="row-link" onclick="M.openMapUnit('${x.id}')">${x.name}: ${esc(x.title)}</button> <span class="small">(${AR(x.topics.length)} محاور، ${qCountLabel(st.total)}، ص ${pagesOf(x)})</span></span></li>`; }).join('')}</ol>
   <p class="small" style="margin:10px 0 0">الضغط على اسم الوحدة يفتح خرائطها ضمن هذا النطاق المتصل، فيأخذك «المحور التالي» إلى الوحدة التي بعدها.</p></section>${foot()}`;
}

/* ---------- محرك التدريب (مشترك بين الوحدة والبنك) ---------- */
function ps(key) { return store.get('ps:' + key, { mode: 'round', cur: null, topic: 'all', status: 'all', round: null }); }
function savePs(key, s) { store.set('ps:' + key, s); }
function orderForRound(list) {
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const un = shuffle(list.filter(q => !answers[q.id])), bad = shuffle(list.filter(q => answers[q.id] && !answers[q.id].ok)), ok = shuffle(list.filter(q => answers[q.id] && answers[q.id].ok));
  return un.concat(bad, ok);
}
function newRound(pool, size) { return { ids: orderForRound(pool).slice(0, size).map(q => q.id), i: 0, res: {}, done: false }; }
function statusFilter(list, st) { return st === 'unanswered' ? list.filter(q => !answers[q.id]) : st === 'wrong' ? list.filter(q => answers[q.id] && !answers[q.id].ok) : list; }

function questionCard(q, opts) {
  // opts: {num, total, showUnit, reveal(boolean), onCheck, context}
  const a = answers[q.id], u = U[q.unit], t = u.topics[q.topic];
  const revealed = opts.revealed;
  const pick = revealed ? (opts.choice != null ? opts.choice : a && a.c) : picks[q.id];
  const optHtml = q.options.map((o, i) => {
    let cls = 'quiz-option', mark = '';
    if (revealed) {
      if (i === q.correct) { cls += ' is-correct'; mark = '<span class="mark">✓ الإجابة الصحيحة</span>'; }
      else if (i === pick) { cls += ' is-wrong'; mark = '<span class="mark">✗ اختيارك</span>'; }
    } else if (i === pick) cls += ' chosen';
    return `<label class="${cls}"><input type="radio" name="opt-${q.id}" value="${i}" ${i === pick ? 'checked' : ''} ${revealed ? 'disabled' : ''} onchange="M.pick('${q.id}',${i})"><span class="option-letter" aria-hidden="true">${LETTERS[i]}</span><span class="otext">${esc(o)}</span>${mark}</label>`;
  }).join('');
  const ok = revealed && pick === q.correct;
  const fb = revealed ? `<div class="quiz-feedback ${ok ? 'feedback-correct' : 'feedback-wrong'}" role="status">
     <h2 class="fb-h">${ok ? '✓ إجابة صحيحة' : (pick == null ? '— لم تُجب عن هذا السؤال' : '✗ إجابة غير صحيحة')}</h2>
     ${ok ? '' : `<p class="fb-row"><strong>الإجابة الصحيحة (${LETTERS[q.correct]}):</strong> ${esc(q.options[q.correct])}</p>`}
     <p class="fb-row"><strong>التعليل:</strong> ${esc(q.why)}</p>
     <p class="fb-row why-near"><strong>لماذا ليس «${esc(q.options[q.near])}»؟</strong> ${esc(q.nearWhy)}</p>
     <div class="src-row">${srcBtn(q.page)}<span class="small">المحور: ${esc(t.title)} · ص ${tPages(t)}</span></div></div>` : '';
  return `<div class="qcard" id="qcard">
   ${opts.dots || ''}
   <div class="qmeta"><span class="badge counter">سؤال ${AR(opts.num)} من ${AR(opts.total)}</span>${opts.showUnit ? `<span class="badge ch-badge" style="--u:${unitTone(u)}">${u.name}</span>` : ''}<span class="badge">${esc(t.title)}</span><span class="badge">${CATS[q.cat]}</span></div>
   <p class="qtext" id="qtext-${q.id}">${qText(q.q)}</p>
   <div role="radiogroup" aria-labelledby="qtext-${q.id}">${optHtml}</div>
   ${revealed ? fb : `<div class="actions" style="margin-bottom:0"><button class="primary has-ic" data-ic="check" id="checkBtn" ${pick == null ? 'disabled' : ''} onclick="${opts.onCheck}">${ic('check')}تحقق من الإجابة</button>${pick == null ? '<span class="small">اختر بديلًا أولًا.</span>' : ''}</div>`}
  </div>`;
}

/* ctx: {key, pool, all, showUnit, roundSize, base(hash), unit} */
function practiceEngine(ctx) {
  const s = ps(ctx.key);
  let html = `<div class="seg round-seg" role="group" aria-label="طريقة التدريب"><button class="${s.mode === 'round' ? 'on' : ''}" aria-pressed="${s.mode === 'round'}" onclick="M.setMode('${ctx.key}','round')">${ctx.roundLabel}</button><button class="${s.mode === 'free' ? 'on' : ''}" aria-pressed="${s.mode === 'free'}" onclick="M.setMode('${ctx.key}','free')">تدرّب بحرية</button></div>`;
  if (s.mode === 'round') {
    let r = s.round;
    if (r && r.ids.some(id => !Q[id])) r = null;
    if (!r || (ctx.scopeSig && r.sig !== ctx.scopeSig)) {
      if (!ctx.pool.length) return html + emptyBox(ctx);
      r = newRound(ctx.pool, ctx.roundSize); r.sig = ctx.scopeSig; s.round = r; savePs(ctx.key, s);
    }
    if (r.done) return html + roundEnd(ctx, r);
    const q = Q[r.ids[r.i]];
    const dots = `<div class="round-dots" aria-hidden="true">${r.ids.map((id, i) => `<span class="rdot ${r.res[id] === true ? 'ok' : r.res[id] === false ? 'bad' : ''} ${i === r.i ? 'cur' : ''}"></span>`).join('')}</div>`;
    const revealed = r.res[q.id] !== undefined;
    html += r.kind === 'due' ? `<p class="small">مراجعة اليوم: ${countQ(r.ids.length)} حان موعدها، الأقدم موعدًا أولًا.</p>` : `<p class="small">جولة من ${AR(r.ids.length)} ${r.ids.length > 10 ? '' : 'أسئلة'}: ما لم تجب عنه أولًا، ثم ما أخطأت فيه، ثم ما أصبت فيه.</p>`;
    html += questionCard(q, { num: r.i + 1, total: r.ids.length, showUnit: ctx.showUnit, revealed, choice: revealed ? r.pick && r.pick[q.id] : null, dots, onCheck: `M.checkRound('${ctx.key}')` });
    const last = r.i === r.ids.length - 1;
    html += `<div class="actions nav-row"><button class="has-ic" data-ic="prev" ${r.i === 0 ? 'disabled' : ''} onclick="M.roundStep('${ctx.key}',-1)">${ic('prev')}السابق</button>
      ${last ? `<button class="primary has-ic" data-ic="finish" onclick="M.roundEnd('${ctx.key}')">${ic('flag')}أنهِ الجولة</button>` : `<button class="${revealed ? 'primary ' : ''}has-ic" data-ic="next" onclick="M.roundStep('${ctx.key}',1)">التالي${ic('next')}</button>`}
      <button class="has-ic" data-ic="topic" onclick="M.openMapQ('${q.id}')">${ic('pin')}راجع المحور</button></div>`;
    return html;
  }
  // تدريب حر
  const pool = ctx.pool;
  html += ctx.freeFilters || '';
  html += `<p class="small" aria-live="polite">${pool.length ? countQ(pool.length) : 'لا أسئلة'} في هذا النطاق.</p>`;
  if (!pool.length) return html + emptyBox(ctx);
  let idx = pool.findIndex(q => q.id === s.cur); if (idx < 0) { idx = 0; s.cur = pool[0].id; savePs(ctx.key, s); }
  const q = pool[idx], a = answers[q.id];
  const revealed = !!a && !picks['re:' + q.id];
  html += questionCard(q, { num: idx + 1, total: pool.length, showUnit: ctx.showUnit, revealed, onCheck: `M.checkFree('${ctx.key}','${q.id}')` });
  html += `<div class="actions nav-row"><button class="has-ic" data-ic="prev" ${idx === 0 ? 'disabled' : ''} onclick="M.freeStep('${ctx.key}',${idx - 1})">${ic('prev')}السابق</button>
    <button class="${revealed ? 'primary ' : ''}has-ic" data-ic="next" ${idx === pool.length - 1 ? 'disabled' : ''} onclick="M.freeStep('${ctx.key}',${idx + 1})">التالي${ic('next')}</button>
    <button class="has-ic" onclick="M.freeRandom('${ctx.key}')" ${pool.length < 2 ? 'disabled' : ''}>${ic('shuffle')}سؤال عشوائي</button>
    ${revealed ? `<button class="has-ic" data-ic="retry" onclick="M.retryQ('${q.id}')">${ic('retry')}أجب مرة أخرى</button>` : ''}
    <button class="has-ic" data-ic="topic" onclick="M.openMapQ('${q.id}')">${ic('pin')}راجع المحور</button></div>`;
  html += `<div class="quiz-numbers" aria-label="الانتقال إلى سؤال">${pool.map((x, i) => { const aa = answers[x.id]; return `<button class="${i === idx ? 'current' : ''} ${aa ? (aa.ok ? 'done-correct' : 'done-wrong') : ''}" aria-label="سؤال ${AR(i + 1)}${aa ? (aa.ok ? '، صحيح' : '، خطأ') : '، لم يُجب'}" onclick="M.freeStep('${ctx.key}',${i})">${AR(i + 1)}${aa ? (aa.ok ? ' ✓' : ' ✗') : ''}</button>`; }).join('')}</div>`;
  return html;
}
function emptyBox(ctx) {
  return `<div class="panel empty-box"><h3>لا توجد أسئلة في هذا الاختيار</h3><p>${ctx.emptyHint || 'غيّر حالة الأسئلة إلى «جميع الأسئلة»، أو وسّع النطاق.'}</p><button onclick="M.resetFilters('${ctx.key}')">اعرض جميع الأسئلة</button></div>`;
}
function roundEnd(ctx, r) {
  const ok = r.ids.filter(id => r.res[id] === true), wrong = r.ids.filter(id => r.res[id] === false), skipped = r.ids.length - ok.length - wrong.length;
  const sc = statsOf(ctx.scopeAll || ctx.pool);
  return `<section class="panel round-end"><h2>أنهيت الجولة: أصبت في ${AR(ok.length)} من ${AR(r.ids.length)}</h2>
  <p>${skipped ? `تخطيت ${countQo(skipped)} دون إجابة. ` : ''}${wrong.length === 1 ? 'أخطأت في سؤال واحد، وهو معروض أدناه مع إجابته الصحيحة وتعليله. ' : wrong.length ? `أخطأت في ${countQo(wrong.length)}، وهي معروضة أدناه مع إجاباتها الصحيحة وتعليلها. ` : 'لا أخطاء في هذه الجولة. '}تقدمك في ${ctx.scopeLabel || 'هذا النطاق'}: ${AR(sc.correct)} إجابة صحيحة من ${AR(sc.total)}.</p>
  ${r.kind === 'due' ? `<p class="small">${wrong.length ? 'عادت الأسئلة الخاطئة إلى الصندوق الأول فتستحق غدًا. ' : ''}${ok.length ? 'والصائبة تأخر موعدها. ' : ''}${dueQs(unitQs(ctx.key)).length ? 'بقي ' + countQ(dueQs(unitQs(ctx.key)).length) + ' مستحقًا اليوم.' : 'لا شيء مستحق اليوم بعد هذه الجولة.'}</p>` : ''}
  <div class="actions"><button class="primary" onclick="M.newRound('${ctx.key}')">جولة أخرى</button>${wrong.length ? `<button class="has-ic" data-ic="retry" onclick="M.retryWrongRound('${ctx.key}')">${ic('retry')}أعد أخطاء الجولة (${AR(wrong.length)})</button>` : ''}${ctx.unit ? `<button onclick="M.go('#unit-${ctx.unit}-home')">${ctx.unit === 'all' ? 'صفحة المقرر كاملًا' : 'صفحة الوحدة'}</button><button onclick="M.go('#unit-${ctx.unit}-maps')">راجع الخرائط</button>` : ''}</div></section>
  ${wrong.map((id, i) => reviewItem(Q[id], { num: r.ids.indexOf(id) + 1, choice: r.pick ? r.pick[id] : null, showUnit: ctx.showUnit })).join('')}`;
}
function topicFilter(u, val) {
  if (val === 'all' || val == null) return () => true;
  if (/^u\d+$/.test(val)) return q => q.unit === val;
  const m = String(val).match(/^(u\d+):(\d+)$/);
  if (m) return q => q.unit === m[1] && q.topic === +m[2];
  if (/^\d+$/.test(String(val)) && !u.isAll) return q => q.topic === +val;   // قيم محفوظة من نسخة سابقة
  return () => true;
}
function topicOptions(u, cur) {
  const opt = (t, label) => { const v = t.unitId + ':' + t.idx; return `<option value="${v}" ${cur === v || (!u.isAll && String(cur) === String(t.idx)) ? 'selected' : ''}>${label}</option>`; };
  if (!u.isAll) return u.topics.map((t, i) => opt(t, AR(i + 1) + '. ' + esc(t.title))).join('');
  return UNITS.map(x => `<optgroup label="${x.name}"><option value="${x.id}" ${cur === x.id ? 'selected' : ''}>كل محاور ${x.name}</option>${x.topics.map((t, i) => opt(t, AR(i + 1) + '. ' + esc(t.title))).join('')}</optgroup>`).join('');
}
function unitPracticeCtx(u) {
  const s = ps(u.id);
  const base = unitQs(u.id);
  let pool = base.filter(topicFilter(u, s.topic));
  pool = statusFilter(pool, s.status);
  const rs = Math.min(10, base.length);
  return { key: u.id, unit: u.id, scopeAll: base, scopeLabel: u.isAll ? 'المقرر كله' : 'أسئلة الوحدة', pool: s.mode === 'round' ? base : pool, showUnit: !!u.isAll, roundSize: rs, roundLabel: u.isAll ? 'جولات من ١٠' : `جولة قصيرة (${AR(rs)})`,
    freeFilters: `<div class="toolbar bk-tools"><select class="topic-pick" aria-label="${u.isAll ? 'الوحدة أو المحور' : 'المحور'}" onchange="M.setFilter('${u.id}','topic',this.value)"><option value="all">${u.isAll ? 'كل الوحدات والمحاور' : 'كل المحاور'}</option>${topicOptions(u, s.topic)}</select>
      <select aria-label="حالة الأسئلة" onchange="M.setFilter('${u.id}','status',this.value)">${[['all', 'جميع الأسئلة'], ['unanswered', 'لم أجب عنها'], ['wrong', 'أخطأت فيها']].map(o => `<option value="${o[0]}" ${s.status === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></div>`,
    emptyHint: s.status === 'wrong' ? 'لا أخطاء مسجلة في هذا النطاق. اختر «جميع الأسئلة» أو محورًا آخر.' : s.status === 'unanswered' ? 'أجبت عن جميع أسئلة هذا النطاق. اختر «جميع الأسئلة» لمراجعتها.' : 'لا أسئلة لهذا المحور في البنك.' };
}
function unitPractice(u) {
  const ctx = unitPracticeCtx(u);
  $('#main').innerHTML = head('تدريب موضوعي · ' + scopeName(u), 'التدريب الموضوعي', `${u.isAll ? 'أسئلة ' + allUnitsGen() + ' معًا. ' : ''}سؤال واحد في كل مرة. اختر بديلًا ثم اضغط «تحقق من الإجابة»؛ لا يظهر التصحيح قبل ذلك. يُحسب التقدم بآخر إجابة لكل سؤال.`) + practiceEngine(ctx) + foot();
}

/* ---------- بنك الأسئلة ---------- */
function bankState() { return store.get('bank', { unit: 'all', cat: 'all', status: 'all', view: 'practice' }); }
function bankPool(b) {
  let list = QS;
  if (UF !== 'all') list = list.filter(q => q.unit === UF);
  if (b.cat !== 'all') list = list.filter(q => q.cat === b.cat);
  return statusFilter(list, b.status);
}
function bankView() {
  const b = bankState(), pool = bankPool(b);
  const sig = [UF, b.cat, b.status].join('|');
  const tools = `<div class="toolbar bk-tools">
    <select aria-label="الفئة" onchange="M.bankSet('cat',this.value)"><option value="all">كل الفئات</option>${Object.entries(CATS).map(([k, v]) => `<option value="${k}" ${b.cat === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
    <select aria-label="حالة الأسئلة" onchange="M.bankSet('status',this.value)">${[['all', 'جميع الأسئلة'], ['unanswered', 'لم أجب عنها'], ['wrong', 'أخطأت فيها']].map(o => `<option value="${o[0]}" ${b.status === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></div>`;
  const s = statsOf(pool);
  let body = `<p class="small" aria-live="polite"><strong>${pool.length ? countQ(pool.length) : 'لا أسئلة'}</strong> في نطاق التصفية${pool.length ? `، أجبت عن ${AR(s.answered)}، صحيحة ${AR(s.correct)}` : ''}.</p>
   <div class="seg" role="group" aria-label="طريقة العرض"><button class="${b.view === 'practice' ? 'on' : ''}" aria-pressed="${b.view === 'practice'}" onclick="M.bankSet('view','practice')">تدرّب سؤالًا سؤالًا</button><button class="${b.view === 'review' ? 'on' : ''}" aria-pressed="${b.view === 'review'}" onclick="M.bankSet('view','review')">اعرض الأسئلة بإجاباتها</button></div>`;
  const ctx = { key: 'bank', pool, scopeLabel: 'نطاق التصفية الحالي', showUnit: true, roundSize: Math.min(10, pool.length), roundLabel: 'جولات من ١٠', scopeSig: sig,
    emptyHint: b.status === 'wrong' ? 'لا أخطاء مسجلة في هذا النطاق بعد. اختر «جميع الأسئلة» أو غيّر الوحدة أو الفئة.' : b.status === 'unanswered' ? 'أجبت عن جميع أسئلة هذا النطاق. اختر «جميع الأسئلة» لمراجعتها.' : 'لا أسئلة تجمع هذه الوحدة وهذه الفئة. جرّب «كل الفئات».' };
  if (b.view === 'review') {
    body += pool.length ? pool.map((q, i) => reviewItem(q, { num: i + 1, choice: answers[q.id] ? answers[q.id].c : null, showUnit: true, practice: true })).join('') : emptyBox(ctx);
  } else body += practiceEngine(ctx);
  $('#main').innerHTML = head(UF === 'all' ? 'المقرر كله' : U[UF].name, 'بنك الأسئلة', `${countQ(QS.length)} اختيار من متعدد من ${allUnitsGen()}، انتُقيت للتعريفات الأساسية وشروط المفاهيم والفروق التي يسهل الخلط بينها. صفِّ بالوحدة والفئة وحالة السؤال، ثم تدرّب أو اعرض الأسئلة بإجاباتها.`) + tools + body + foot();
}
function reviewItem(q, o) {
  const u = U[q.unit], ok = o.choice === q.correct;
  const status = o.choice == null ? (o.practice ? 'لم تُجب عنه بعد' : 'متروك (صفر)') : ok ? '✓ صحيح' : '✗ خطأ';
  return `<article class="panel review ${o.choice == null ? '' : ok ? 'r-ok' : 'r-bad'}">
   <div class="qmeta"><span class="badge counter">${AR(o.num)}</span>${o.showUnit ? `<span class="badge ch-badge" style="--u:${unitTone(u)}">${u.name}</span>` : ''}<span class="badge">${CATS[q.cat]}</span><span class="badge">${status}</span></div>
   <p class="qtext">${qText(q.q)}</p>
   <ul class="opts rv-opts">${q.options.map((x, i) => `<li class="${i === q.correct ? 'ok' : i === o.choice ? 'bad' : ''}"><span class="rv-mark" aria-hidden="true">${i === q.correct ? '✓' : i === o.choice ? '✗' : ''}</span>${LETTERS[i]}. ${esc(x)}${i === q.correct ? ' <strong>(الصحيحة)</strong>' : ''}${i === o.choice && !ok ? ' <strong>(اختيارك)</strong>' : ''}</li>`).join('')}</ul>
   <p><strong>التعليل:</strong> ${esc(q.why)}</p><p class="why-near"><strong>لماذا ليس «${esc(q.options[q.near])}»؟</strong> ${esc(q.nearWhy)}</p>
   <div class="src-row">${srcBtn(q.page)}</div></article>`;
}

/* ---------- تمارين الترتيب والتوصيل ----------
   مصدرها books/<المعرّف>/data/exercises.js، ويُحمَّل لكتاب عليه exercises: true في data/library.js.
   ترتيب: items بالترتيب الصحيح (يُخلط عند العرض). توصيل: pairs = [[العنصر، مقابله]] وكل مقابل فريد.
   النتائج في مساحة الكتاب بمفتاح drills، مستقلة عن إحصاءات الأسئلة والمراجعة المتباعدة. */
const DR = {};                                      // حالة كل تمرين في الذاكرة: ترتيب العرض أو الاختيارات، وهل صُحّح
const DRI = {};                                     // رقم التمرين المفتوح لكل نطاق ونوع
const exOf = (uid, type) => EX.filter(x => (uid === 'all' || x.unit === uid) && (!type || x.type === type));
const drTotal = x => x.type === 'order' ? x.items.length : x.pairs.length;
const itemsN = n => n === 2 ? 'عنصران' : n >= 3 && n <= 10 ? AR(n) + ' عناصر' : AR(n) + ' عنصرًا';
const exN = n => n === 1 ? 'تمرين واحد' : n === 2 ? 'تمرينان' : n >= 3 && n <= 10 ? AR(n) + ' تمارين' : AR(n) + ' تمرينًا';
function shuffleIdx(n) { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/* تُهمَل نتيجة تمرين تغيّر عدد عناصره بعد حفظها */
function drResults() { const raw = store.get('drills', {}) || {}, out = {}; EX.forEach(x => { const r = raw[x.id]; if (r && r.total === drTotal(x)) out[x.id] = r; }); return out; }
function drState(x, fresh) {
  if (!DR[x.id] || fresh) {
    if (x.type === 'order') { let sh; do { sh = shuffleIdx(x.items.length); } while (x.items.length > 1 && sh.every((v, i) => v === i)); DR[x.id] = { order: sh, checked: false }; }
    else DR[x.id] = { picks: {}, checked: false, opts: shuffleIdx(x.pairs.length) };
  }
  return DR[x.id];
}
const drScore = (x, st) => x.type === 'order' ? st.order.filter((v, i) => v === i).length : x.pairs.filter((_, i) => st.picks[i] === i).length;
function drillDash() {
  const res = drResults(), done = EX.filter(x => res[x.id]).length, full = EX.filter(x => res[x.id] && res[x.id].best === res[x.id].total).length;
  return `<h3 style="margin-top:14px">تمارين الترتيب والتوصيل</h3><p class="small" style="margin:0">${done ? `حللت ${exN(done)} من ${AR(EX.length)}، وأتممت ${AR(full)} منها دون خطأ في إحدى محاولاتك.` : `في الكتاب ${exN(EX.length)} للترتيب والتوصيل، ولم تحل شيئًا منها بعد.`} نتائجها لا تدخل في نسب الإنجاز والدقة أعلاه.</p>`;
}
function orderList(x, st) {
  const n = st.order.length;
  return `<ol class="ordlist" aria-label="العناصر بترتيبك الحالي">${st.order.map((k, pos) => {
    const name = x.items[k], ok = k === pos;
    return `<li class="ordrow${st.checked ? (ok ? ' is-right' : ' is-wrong') : ''}"><span class="ordnum">${AR(pos + 1)}</span><span class="ordtext">${esc(name)}</span>${st.checked ? `<span class="tag">${ok ? 'في موضعه' : 'موضعه الصحيح: ' + AR(k + 1)}</span>` : `<span class="ordbtns">
      <button type="button" class="iconbtn" data-mv="${pos}:-1" ${pos === 0 ? 'disabled' : ''} onclick="M.drMove('${x.id}',${pos},-1)" aria-label="انقل «${esc(name)}» إلى الموضع ${AR(pos)}">${ic('up', '')}</button>
      <button type="button" class="iconbtn" data-mv="${pos}:1" ${pos === n - 1 ? 'disabled' : ''} onclick="M.drMove('${x.id}',${pos},1)" aria-label="انقل «${esc(name)}» إلى الموضع ${AR(pos + 2)}">${ic('down', '')}</button></span>`}</li>`;
  }).join('')}</ol><p class="sr-only" role="status" id="drlive"></p>`;
}
function matchList(x, st) {
  return `<div class="mhead" aria-hidden="true"><span>${esc(x.left)}</span><span>${esc(x.right)}</span></div><div class="mlist">${x.pairs.map((pr, i) => {
    const pick = st.picks[i], ok = pick === i;
    const opts = '<option value="">— اختر —</option>' + st.opts.map(j => { const used = Object.keys(st.picks).some(k => +k !== i && st.picks[k] === j);
      return `<option value="${j}" ${pick === j ? 'selected' : ''}>${esc(x.pairs[j][1])}${used ? ' (مستعمل)' : ''}</option>`; }).join('');
    return `<div class="mrow${st.checked ? (ok ? ' is-right' : ' is-wrong') : ''}"><label class="mleft" for="m-${x.id}-${i}">${esc(pr[0])}</label>
      <div class="mright"><select id="m-${x.id}-${i}" ${st.checked ? 'disabled' : ''} onchange="M.drPick('${x.id}',${i},this.value)">${opts}</select>${st.checked ? `<span class="tag">${ok ? 'صحيح' : 'الصحيح: ' + esc(pr[1])}</span>` : ''}</div></div>`;
  }).join('')}</div>`;
}
function drillsView(u) {
  const kind = R.tab, isO = kind === 'order', list = exOf(u.id, kind), res = drResults(), key = kind + ':' + u.id;
  let i = DRI[key] != null ? DRI[key] : +store.get('drI:' + key, 0) || 0;
  if (!(i >= 0 && i < list.length)) i = 0;
  DRI[key] = i;
  const x = list[i], st = drState(x), total = drTotal(x), r = res[x.id], done = list.filter(e => res[e.id]).length;
  let h = head(scopeName(u) + (u.isAll ? '' : ' · ص ' + pagesOf(u)), isO ? 'تمارين الترتيب' : 'تمارين التوصيل',
    (isO ? 'رتّب عناصر كل تسلسل كما ورد في ' + DW() + '، بزرّي أعلى وأسفل.' : 'صِل كل عنصر بما يقابله في ' + DW() + '، باختيار المقابل من القائمة.') + ' لا يظهر التصحيح قبل أن تضغط «تحقق». نتائج التمارين تُحفظ مستقلة، ولا تدخل في إحصاءات الأسئلة.');
  h += `<div class="dr-bar"><label class="small" for="drsel">التمرين</label><select id="drsel" onchange="M.drSel('${u.id}','${kind}',this.value)">${list.map((e, j) => { const rr = res[e.id];
      return `<option value="${j}" ${j === i ? 'selected' : ''}>${esc(AR(j + 1) + '. ' + (u.isAll ? U[e.unit].name + ' — ' : '') + e.title + (rr ? ' (آخر نتيجة ' + AR(rr.last) + ' من ' + AR(rr.total) + ')' : ''))}</option>`; }).join('')}</select>
    <p class="small" style="margin:0">ما حللته من هذه التمارين: ${AR(done)} من ${AR(list.length)}.</p></div>
    <div class="actions"><button class="has-ic" data-ic="prev" ${i === 0 ? 'disabled' : ''} onclick="M.drStep('${u.id}','${kind}',-1)">${ic('prev')}التمرين السابق</button><button class="has-ic" data-ic="next" ${i >= list.length - 1 ? 'disabled' : ''} onclick="M.drStep('${u.id}','${kind}',1)">التمرين التالي${ic('next')}</button></div>
    <section class="panel"><div class="dr-meta small"><span>${isO ? 'ترتيب' : 'توصيل'}، ${itemsN(total)}</span><span>${U[x.unit].name} · ص ${(x.pages || [x.page]).map(AR).join('، ')}</span>${r ? `<span>أفضل نتيجة: ${AR(r.best)} من ${AR(r.total)}</span>` : ''}</div>
    <h2 class="drtitle" id="drt" tabindex="-1">${esc(x.title)}</h2><p>${esc(x.prompt)}</p>${isO ? orderList(x, st) : matchList(x, st)}`;
  if (!st.checked) {
    const ready = isO || Object.keys(st.picks).length === total;
    h += `<div class="actions"><button class="primary" ${ready ? '' : 'disabled'} onclick="M.drCheck('${x.id}')">تحقق</button><button class="has-ic" data-ic="shuffle" onclick="M.drReset('${x.id}')">${ic('shuffle')}اخلط من جديد</button>${ready ? '' : '<span class="small">اختر مقابلًا لكل عنصر أولًا.</span>'}</div>`;
  } else {
    const sc = drScore(x, st), all = sc === total;
    h += `<div class="quiz-feedback ${all ? 'feedback-correct' : 'feedback-wrong'}" role="status" tabindex="-1" id="drfb"><p class="fb-h">${all ? 'كل العناصر في موضعها الصحيح' : 'صحيح ' + AR(sc) + ' من ' + AR(total)}</p>
      ${isO && !all ? `<p style="margin:.4em 0 .2em"><strong>الترتيب الصحيح كما في ${DW()}</strong></p><ol class="ar-list" style="margin:0;padding-inline-start:1.4em">${x.items.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
      ${x.note ? `<p class="small" style="margin:.6em 0 0">${esc(x.note)}</p>` : ''}
      <div class="actions" style="margin-bottom:0">${(x.pages || [x.page]).map(p => srcBtn(p)).join('')}${x.topic != null ? `<button class="has-ic" data-ic="pin" onclick="M.openMap('${x.unit}',${x.topic})">${ic('pin')}خريطة المحور</button>` : ''}<button class="has-ic" data-ic="retry" onclick="M.drReset('${x.id}')">${ic('retry')}أعد التمرين</button>${i < list.length - 1 ? `<button class="primary" onclick="M.drStep('${u.id}','${kind}',1)">التمرين التالي</button>` : ''}</div></div>`;
  }
  $('#main').innerHTML = h + '</section>' + foot();
}
/* زر قائمة الوحدات يُبنى بعد الرسم مباشرة، فيُؤجَّل التركيز إليه */
function focusScope() { setTimeout(() => drFocus('#scopeBtn'), 0); }
function drFocus(sel) { const el = document.querySelector(sel); if (el) el.focus(); }

/* ---------- الاختبارات ---------- */
const fmtTime = ms => { ms = Math.max(0, ms); const t = Math.ceil(ms / 1000), m = Math.floor(t / 60), s = t % 60; return AR(m) + ':' + AR(String(s).padStart(2, '0')); };
function drawExam(unitIds, count) {
  const sizes = unitIds.map(id => unitQs(id).length), total = sizes.reduce((a, b) => a + b, 0);
  count = Math.min(count, total);
  // توزيع نسبي بحسب حجم بنك كل وحدة (أكبر الباقي)، مع سؤال واحد على الأقل لكل وحدة إن أمكن
  let alloc = sizes.map(s => Math.floor(s * count / total));
  if (count >= unitIds.length) alloc = alloc.map(a => Math.max(1, a));
  while (alloc.reduce((a, b) => a + b, 0) > count) { const i = alloc.indexOf(Math.max(...alloc)); alloc[i]--; }
  const rem = sizes.map((s, i) => ({ i, r: s * count / total - Math.floor(s * count / total) })).sort((a, b) => b.r - a.r);
  let k = 0; while (alloc.reduce((a, b) => a + b, 0) < count) { const i = rem[k % rem.length].i; if (alloc[i] < sizes[i]) alloc[i]++; k++; }
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let ids = [];
  unitIds.forEach((id, ui) => {
    // تمثيل المحاور: سحب دوري من محاور الوحدة
    const byTopic = {}; shuffle(unitQs(id)).forEach(q => { (byTopic[q.topic] = byTopic[q.topic] || []).push(q.id); });
    const lists = shuffle(Object.values(byTopic)); const picked = [];
    while (picked.length < alloc[ui] && lists.some(l => l.length)) lists.forEach(l => { if (l.length && picked.length < alloc[ui]) picked.push(l.shift()); });
    ids = ids.concat(picked);
  });
  return shuffle([...new Set(ids)]);
}
function startExam(scope, unitIds, count) {
  const ids = drawExam(unitIds, count), dur = ids.length * 60000, now = Date.now();
  const e = { scope, units: unitIds, ids, ans: {}, cur: 0, start: now, end: now + dur, dur, submitted: false };
  store.set('exam:' + scope, e); return e;
}
function activeExams() { return ['all'].concat(UNITS.map(u => u.id)).map(s => store.get('exam:' + s, null)).filter(e => e && !e.submitted && e.end > Date.now()); }
function checkExpiredExams() {
  ['all'].concat(UNITS.map(u => u.id)).forEach(s => { const e = store.get('exam:' + s, null); if (e && !e.submitted && Date.now() >= e.end) finishExam(e, true); });
}
function finishExam(e, timeout) {
  e.submitted = true; e.finishedAt = Math.min(Date.now(), e.end); e.timeout = !!timeout;
  const score = e.ids.filter(id => e.ans[id] === Q[id].correct).length;
  const per = {}; e.ids.forEach(id => { const u = Q[id].unit; per[u] = per[u] || { t: 0, c: 0, b: 0, n: 0 }; per[u].t++; if (e.ans[id] == null) per[u].n++; else if (e.ans[id] === Q[id].correct) per[u].c++; else per[u].b++; });
  e.result = { score, total: e.ids.length, per };
  store.set('exam:' + e.scope, e);
  const h = store.get('hist:' + e.scope, []); h.unshift({ d: e.finishedAt, s: score, t: e.ids.length, used: e.finishedAt - e.start }); store.set('hist:' + e.scope, h.slice(0, 10));
}
function examArea(scope) {
  const e = store.get('exam:' + scope, null);
  if (!e) return null;
  if (e.submitted) return examResult(e);
  return examRunning(e);
}
function examRunning(e) {
  const q = Q[e.ids[e.cur]], answered = Object.keys(e.ans).length, n = e.ids.length;
  const opt = q.options.map((o, i) => `<label class="quiz-option ${e.ans[q.id] === i ? 'chosen' : ''}"><input type="radio" name="ex-${q.id}" value="${i}" ${e.ans[q.id] === i ? 'checked' : ''} onchange="M.examPick('${e.scope}',${i})"><span class="option-letter" aria-hidden="true">${LETTERS[i]}</span><span class="otext">${esc(o)}</span></label>`).join('');
  const conf = e.confirm ? `<section class="panel confirm" role="alertdialog" aria-labelledby="cfT"><h3 id="cfT">قبل التسليم</h3><p>${n - answered ? `لم تجب عن ${countQo(n - answered)}: ${e.ids.map((id, i) => e.ans[id] == null ? `<button class="row-link" onclick="M.examGo('${e.scope}',${i})">${AR(i + 1)}</button>` : '').filter(Boolean).join('، ')}. درجة السؤال المتروك صفر.` : 'أجبت عن جميع الأسئلة.'} بعد التسليم يظهر التصحيح ولا يمكن تعديل الإجابات.</p><div class="actions" style="margin-bottom:0"><button class="primary" onclick="M.examSubmit('${e.scope}')">تأكيد التسليم</button><button onclick="M.examConfirm('${e.scope}',false)">عودة إلى الأسئلة</button></div></section>` : '';
  timerHandle = setInterval(() => { const el = document.getElementById('timer'); if (!el) return; const left = e.end - Date.now(); el.querySelector('span').textContent = fmtTime(left); el.classList.toggle('low', left < 60000); if (left <= 0) { clearInterval(timerHandle); timerHandle = null; finishExam(store.get('exam:' + e.scope), true); rerender(); } }, 1000);
  return `<div class="timerbar"><span class="timer ${e.end - Date.now() < 60000 ? 'low' : ''}" id="timer" role="timer" aria-label="الوقت المتبقي">${ic('exam', '')}<span>${fmtTime(e.end - Date.now())}</span></span><span class="small">أجبت عن ${AR(answered)} من ${AR(n)}</span><button class="primary" onclick="M.examConfirm('${e.scope}',true)">سلّم الاختبار</button></div>
  ${conf}
  <div class="qcard mock-q"><div class="qmeta"><span class="badge counter">سؤال ${AR(e.cur + 1)} من ${AR(n)}</span>${e.scope === 'all' ? `<span class="badge ch-badge" style="--u:${unitTone(U[q.unit])}">${U[q.unit].name}</span>` : ''}</div>
   <p class="qtext" id="exq">${qText(q.q)}</p><div role="radiogroup" aria-labelledby="exq">${opt}</div>
   ${e.ans[q.id] != null ? `<button class="sourcebtn" style="margin-top:6px" onclick="M.examClear('${e.scope}')">امسح إجابتي</button>` : ''}</div>
  <div class="actions nav-row"><button class="has-ic" data-ic="prev" ${e.cur === 0 ? 'disabled' : ''} onclick="M.examGo('${e.scope}',${e.cur - 1})">${ic('prev')}السابق</button><button class="has-ic primary" data-ic="next" ${e.cur === n - 1 ? 'disabled' : ''} onclick="M.examGo('${e.scope}',${e.cur + 1})">التالي${ic('next')}</button></div>
  <div class="quiz-numbers" aria-label="الانتقال إلى سؤال">${e.ids.map((id, i) => `<button class="${i === e.cur ? 'current' : ''} ${e.ans[id] != null ? 'answered' : ''}" aria-label="سؤال ${AR(i + 1)}${e.ans[id] != null ? '، مجاب' : '، دون إجابة'}" onclick="M.examGo('${e.scope}',${i})">${AR(i + 1)}${e.ans[id] != null ? ' •' : ''}</button>`).join('')}</div>
  <div class="legend-row"><span><i class="a"></i>أُجيب عنه (•)</span><span><i></i>دون إجابة</span></div>
  <p class="small">يمكنك التنقل وتعديل الإجابات قبل التسليم. لا يظهر التصحيح أثناء الاختبار. يُحفظ كل اختيار فورًا، ويستمر الوقت إذا غادرت الصفحة.</p>`;
}
function examResult(e) {
  const r = e.result, used = (e.finishedAt - e.start);
  const unanswered = e.ids.filter(id => e.ans[id] == null).length, wrong = r.total - r.score - unanswered;
  const filter = e.reviewFilter || 'all';
  const list = e.ids.map((id, i) => ({ q: Q[id], i, c: e.ans[id] })).filter(x => filter === 'all' || x.c !== x.q.correct).filter(x => !e.reviewUnit || x.q.unit === e.reviewUnit);
  const perRows = Object.entries(r.per).sort((a, b) => U[a[0]].number - U[b[0]].number);
  return `<section class="panel"><div class="eyebrow">النتيجة${e.timeout ? ' · انتهى الوقت فصُحّحت المحاولة تلقائيًّا' : ''}</div>
   <p class="score-big">${AR(r.score)} / ${AR(r.total)} <span class="small">(${AR(pct(r.score, r.total))}٪)</span></p>
   <div class="score-grid"><div class="kpi"><span class="k-label">صحيحة</span><span class="k-val">${AR(r.score)}</span></div><div class="kpi"><span class="k-label">خاطئة</span><span class="k-val">${AR(wrong)}</span></div><div class="kpi"><span class="k-label">متروكة</span><span class="k-val">${AR(unanswered)}</span></div><div class="kpi"><span class="k-label">الوقت المستغرق</span><span class="k-val">${fmtTime(used)}</span><span class="k-sub">من ${fmtTime(e.dur)}</span></div></div>
   <p class="small">القاعدة: درجة واحدة لكل إجابة صحيحة، ولا خصم على الخطأ، والسؤال المتروك درجته صفر. النتيجة تقيس هذه المحاولة التدريبية، ولا تتنبأ بدرجة الاختبار الفعلي.</p>
   ${e.scope === 'all' ? `<h3>النتيجة بحسب الوحدة</h3><div class="scroll"><table class="result-table"><thead><tr><th scope="col">الوحدة</th><th scope="col">الأسئلة</th><th scope="col">صحيحة</th><th scope="col">خاطئة</th><th scope="col">متروكة</th><th scope="col">النسبة</th></tr></thead><tbody>${perRows.map(([id, p]) => `<tr><td><button class="row-link" onclick="M.examReviewUnit('${e.scope}','${id}')">${U[id].name}</button></td><td>${AR(p.t)}</td><td>${AR(p.c)}</td><td>${AR(p.b)}</td><td>${AR(p.n)}</td><td>${AR(pct(p.c, p.t))}٪</td></tr>`).join('')}</tbody></table></div>` : ''}
   <div class="actions"><button class="primary has-ic" data-ic="retry" onclick="M.examRetry('${e.scope}')">${ic('retry')}أعد الاختبار بأسئلة مسحوبة جديدة</button><button onclick="M.examNew('${e.scope}')">إعداد جديد</button></div></section>
  <div class="sectionhead review-head"><h2>مراجعة الإجابات</h2><div class="seg" role="group" aria-label="تصفية المراجعة"><button class="${filter === 'all' ? 'on' : ''}" aria-pressed="${filter === 'all'}" onclick="M.examFilter('${e.scope}','all')">كل الأسئلة</button><button class="${filter === 'bad' ? 'on' : ''}" aria-pressed="${filter === 'bad'}" onclick="M.examFilter('${e.scope}','bad')">الأخطاء والمتروكة (${AR(wrong + unanswered)})</button></div></div>
  ${e.reviewUnit ? `<p class="small">معروض: ${U[e.reviewUnit].name} فقط. <button class="row-link small" onclick="M.examReviewUnit('${e.scope}',null)">اعرض كل الوحدات</button></p>` : ''}
  ${list.length ? list.map(x => reviewItem(x.q, { num: x.i + 1, choice: x.c == null ? null : x.c, showUnit: e.scope === 'all' })).join('') : '<p class="panel empty-box">لا أخطاء ولا أسئلة متروكة في هذه المحاولة.</p>'}`;
}
function historyHtml(scope) {
  const h = store.get('hist:' + scope, []);
  if (!h.length) return '';
  return `<section class="panel"><h3>محاولاتك السابقة</h3><ol class="history">${h.map(x => `<li>${new Date(x.d).toLocaleDateString('ar-SA-u-nu-arab', { day: 'numeric', month: 'long' })} — ${AR(x.s)} من ${AR(x.t)} (${AR(pct(x.s, x.t))}٪) في ${fmtTime(x.used)}</li>`).join('')}</ol></section>`;
}
function unitExam() { return mockView(); }
function mockOneView(u) {
  const n = unitQs(u.id).length, area = examArea(u.id);
  $('#main').innerHTML = head(u.name, 'الاختبار الشامل', 'أسئلة ' + u.name + ' في جولة واحدة موقوتة، مع نتيجة مفصلة. المحاكاة للتدريب وليست نموذجًا رسميًّا.') +
    (area || `<section class="panel"><h2>قبل البدء</h2><p>${countQ(n)} في ${countMin(n)} (دقيقة لكل سؤال): تُسحب جميع أسئلة ${u.name} بترتيب عشوائي، دون تكرار، وتغطي محاورها. لا يظهر التصحيح حتى تسلّم أو ينتهي الوقت.</p>
     <button class="primary has-ic" data-ic="play" onclick="M.examStartOne()">${ic('play')}ابدأ الاختبار، ${countMin(n)}</button></section>`) + historyHtml(u.id) + foot();
}
function mockView() {
  if (UF !== 'all') return mockOneView(U[UF]);
  const area = examArea('all');
  const sel = store.get('mockSel', { units: UNITS.map(u => u.id), count: 20 });
  const avail = QS.filter(q => sel.units.includes(q.unit)).length;
  const counts = [10, 20, 30, 40].filter(c => c < avail); counts.push(avail);
  const count = Math.min(sel.count, avail);
  $('#main').innerHTML = head('المقرر كله', 'الاختبار الشامل', 'أسئلة من الوحدات التي تختارها في جولة واحدة موقوتة، مع نتيجة مفصلة لكل وحدة. المحاكاة للتدريب وليست نموذجًا رسميًّا للاختبار.') +
    (area || `<section class="panel"><h2>إعداد الجولة</h2>
     <p>تُوزَّع الأسئلة على الوحدات المختارة بنسبة حجم بنك كل وحدة، مع سحب دوري من محاورها حتى تُمثَّل، ودون تكرار داخل المحاولة. لكل سؤال دقيقة واحدة.</p>
     ${(C.examPresets || []).length ? `<div class="actions presets" role="group" aria-label="نطاقات جاهزة">${C.examPresets.map((p, i) => { const on = p.units.length === sel.units.length && p.units.every(u => sel.units.includes(u)); return `<button class="${on ? 'on' : ''}" aria-pressed="${on}" onclick="M.mockPreset(${i})">${esc(p.label)}</button>`; }).join('')}</div><p class="small">${C.examPresets.map(p => `<strong>${esc(p.label)}</strong>: ${esc(p.note)}`).join('. ')}.</p>` : ''}
     <fieldset class="chips"><legend>الوحدات المشمولة</legend>${UNITS.map(u => `<label class="chip"><input type="checkbox" ${sel.units.includes(u.id) ? 'checked' : ''} onchange="M.mockUnit('${u.id}',this.checked)"><span>${AR(u.number)}</span><span class="sr-only">${u.name}</span></label>`).join('')}</fieldset>
     <label for="mockCount"><strong>عدد الأسئلة والمدة</strong></label>
     <select id="mockCount" onchange="M.mockCount(+this.value)" ${avail ? '' : 'disabled'}>${avail ? [...new Set(counts)].map(c => `<option value="${c}" ${c === count ? 'selected' : ''}>${AR(c)} سؤالًا في ${AR(c)} دقيقة${c === avail ? ' (كل أسئلة الوحدات المختارة)' : ''}</option>`).join('') : '<option>اختر وحدة واحدة على الأقل</option>'}</select>
     <p class="small">في الوحدات المختارة ${AR(avail)} سؤالًا متاحًا.</p>
     <button class="primary has-ic" data-ic="play" ${avail ? '' : 'disabled'} onclick="M.examStartAll()">${ic('play')}ابدأ الاختبار الشامل</button></section>
     <section class="panel"><h3>قبل أن تبدأ</h3><p>لا تظهر التصحيحات حتى تسلّم الجولة أو ينتهي الوقت. درجة واحدة لكل سؤال، ولا خصم على الخطأ، والسؤال المتروك درجته صفر.</p><p>يستمر الوقت إذا غادرت الصفحة، ويمكنك العودة لإكمال الجولة من المتصفح نفسه.</p></section>` + historyHtml('all')) + foot();
}

/* ---------- الخرائط ---------- */
let mapState = { unit: null, topic: 0, branch: -1 };
function mapsView(u) {
  if (mapState.unit !== u.id) mapState = { unit: u.id, topic: 0, branch: -1 };
  if (mapState.topic >= u.topics.length) mapState.topic = 0;
  const ti = mapState.topic, t = u.topics[ti], b = mapState.branch, tu = U[t.unitId];
  const nq = topicQs(t).length;
  const opts = u.isAll
    ? UNITS.map(x => `<optgroup label="${x.name}">${x.topics.map(y => { const gi = ALL.topics.indexOf(y); return `<option value="${gi}" ${gi === ti ? 'selected' : ''}>${AR(y.idx + 1)}. ${esc(y.title)}</option>`; }).join('')}</optgroup>`).join('')
    : u.topics.map((x, i) => `<option value="${i}" ${i === ti ? 'selected' : ''}>${AR(i + 1)}. ${esc(x.title)}</option>`).join('');
  const prevT = u.topics[ti - 1], nextT = u.topics[ti + 1];
  const crossNote = u.isAll && nextT && nextT.unitId !== t.unitId ? `<p class="small">آخر محاور ${tu.name}؛ «المحور التالي» ينقلك إلى ${U[nextT.unitId].name}.</p>` : '';
  $('#main').innerHTML = head('خريطة تفاعلية، ' + AR(ti + 1) + ' من ' + AR(u.topics.length) + (u.isAll ? '، ' + tu.name : ''), 'خرائط ' + scopeName(u), 'اختر محورًا ثم اضغط فروعه لقراءة الشرح. حاول إعادة بناء الخريطة من ذاكرتك بعد قراءتها.') +
  `<div class="toolbar"><select class="topic-pick" aria-label="اختر محور الخريطة" onchange="M.mapTopic(+this.value)">${opts}</select>${srcBtn(t.from)}</div>
  <div class="panel"><div class="small">${u.isAll ? tu.name + ': ' + esc(tu.title) + ' · ' : ''}${DW()} ص ${tPages(t)}</div><p>${esc(t.intro)}</p>
   ${tPath(t)}<div class="maproot"><strong>${esc(t.title)}</strong></div>
   <div class="branches">${t.nodes.map((n, i) => `<button class="branch lv${nLv(n)}" aria-expanded="${b === i}" aria-controls="branchdetail" onclick="M.mapBranch(${i})"><span>${nMark(n)}${esc(n[0])}</span>${nParent(t.nodes, i) ? `<small class="under">فرع من: ${esc(nParent(t.nodes, i)[0])}</small>` : ''}<small>${b === i ? 'الفرع مفتوح' : 'اضغط لقراءة العلاقة والشرح'} ←</small></button>`).join('')}</div>
   ${b >= 0 ? `<div class="detail" id="branchdetail" tabindex="-1">${nParent(t.nodes, b) ? `<div class="tpath">فرع من: ${esc(nParent(t.nodes, b)[0])}</div>` : ''}<h3>${esc(t.nodes[b][0])}</h3><p>${esc(t.nodes[b][1])}</p><div class="src-row">${srcBtn(t.nodes[b][2], 'راجع الأصل · ص ' + nPage(t.nodes[b]))}</div></div>` : '<p class="small" style="text-align:center;margin-top:20px" id="branchdetail">تتفرع الفكرة الرئيسة إلى المفاهيم المرتبطة بها</p>'}
   <div class="note">مفتاح الاسترجاع: ${esc(t.key)}</div></div>
  <div class="actions nav-row"><button class="has-ic" data-ic="prev" ${prevT ? '' : 'disabled'} onclick="M.mapTopic(${ti - 1})">${ic('prev')}المحور السابق</button><button class="primary has-ic" data-ic="next" ${nextT ? '' : 'disabled'} onclick="M.mapTopic(${ti + 1})">المحور التالي${ic('next')}</button>
   <button ${nq ? '' : 'disabled'} onclick="M.practiceTopic('${u.id}','${t.unitId}:${t.idx}')">تدرّب على أسئلة هذا المحور${nq ? ' (' + AR(nq) + ')' : ''}</button></div>
   ${crossNote}${nq ? '' : '<p class="small">لا توجد لهذا المحور أسئلة في البنك المختار؛ تفاصيله في الخريطة والخلاصة.</p>'}` + foot();
}

/* ---------- المقارنات ---------- */
let cmpState = {};
function tableHtml(c) {
  return `<div class="panel scroll"><table${c.kind ? ` class="ktable" data-k="${c.kind}"` : ''}><caption class="sr-only">${esc(c.title)}</caption><thead><tr>${c.headings.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${c.rows.map((r, ri) => `<tr class="${c.lv ? 'rlv' + (c.lv[ri] || 1) : ''}">${r.map((x, i) => i === 0 ? `<th scope="row" style="background:none;border-bottom:1px solid var(--line);font-family:var(--read);font-size:1rem;color:var(--navy)">${esc(x)}</th>` : `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function compareView(u) {
  const key = cmpState[u.id] && u.comparisons.some(c => c.key === cmpState[u.id]) ? cmpState[u.id] : u.comparisons[0].key;
  const c = u.comparisons.find(x => x.key === key), ci = u.comparisons.indexOf(c);
  const opt = x => `<option value="${x.key}" ${x.key === key ? 'selected' : ''}>${esc(x.title)}</option>`;
  const opts = u.isAll ? UNITS.map(x => `<optgroup label="${x.name}">${x.comparisons.map(opt).join('')}</optgroup>`).join('') : u.comparisons.map(opt).join('');
  const prev = u.comparisons[ci - 1], next = u.comparisons[ci + 1];
  $('#main').innerHTML = head('الفهم بالمقارنة، ' + scopeName(u) + (u.isAll ? '، ' + AR(ci + 1) + ' من ' + AR(u.comparisons.length) : ''), 'افصل بين الأفكار المتشابهة', 'قارن وفق معيار ثابت، ثم استرجع الفرق مع مثال من ' + DW() + '.') +
  `<div class="toolbar"><select aria-label="اختر المقارنة" onchange="M.cmp('${u.id}',this.value)">${opts}</select>${srcBtn(firstNum(c.ref))}</div>
  <p class="small">${u.isAll ? '<strong>' + U[c.unitId].name + '</strong> · ' : ''}${esc(c.desc)} الإحالة: ${esc(c.ref)}.</p>${tableHtml(c)}${c.note ? `<p class="tbl-note">${esc(c.note)}</p>` : '<p class="tbl-note">محتوى الجدول من ' + DW() + '، بصياغة مختصرة.</p>'}
  <div class="actions nav-row"><button class="has-ic" data-ic="prev" ${prev ? '' : 'disabled'} onclick="M.cmp('${u.id}','${prev ? prev.key : ''}')">${ic('prev')}المقارنة السابقة</button><button class="primary has-ic" data-ic="next" ${next ? '' : 'disabled'} onclick="M.cmp('${u.id}','${next ? next.key : ''}')">المقارنة التالية${ic('next')}</button></div>` + foot();
}

/* ---------- الأعلام والنظريات ---------- */
function figRows(list) {
  return list.length ? list.map(f => `<tr><td data-label="العلم"><strong>${esc(f.name)}</strong><p class="small">${esc(f.field)}</p></td><td data-label="النظرية / الفكرة"><span class="th-main">${esc(f.idea)}</span></td><td data-label="الشرح">${esc(f.explain)}${f.compare ? `<p class="small" style="margin-top:6px">وجه المقارنة: ${esc(f.compare)}</p>` : ''}</td><td data-label="الوحدة" class="ch-cell">${U[f.unit].name}</td><td data-label="الصفحة">${srcBtn(f.page, 'ص ' + AR(f.page))}</td></tr>`).join('')
    : '<tr><td colspan="5" class="empty-row">لا نتائج. امسح البحث أو اختر «كل الوحدات».</td></tr>';
}
const figCount = (n, t) => n === t ? AR(t) + ' مدخلًا' : AR(n) + ' من ' + AR(t) + ' مدخلًا';
const allFigures = () => UNITS.flatMap(u => u.figures.map(f => Object.assign({ unit: u.id }, f)));
function figTable(list) {
  return `<div class="fig-wrap"><table class="fig-table"><thead><tr><th scope="col">العلم</th><th scope="col">النظرية / الفكرة</th><th scope="col">الشرح المركز</th><th scope="col">الوحدة</th><th scope="col">الصفحة</th></tr></thead><tbody id="figBody">${figRows(list)}</tbody></table></div>`;
}
function unitFigures(u) {
  const list = u.figures;
  $('#main').innerHTML = head('الأعلام والنظريات · ' + scopeName(u), u.isAll ? 'الأعلام والنظريات في المقرر' : 'الأعلام والنظريات في الوحدة', (u.isAll ? 'جميع الأسماء والنظريات الواردة في ' + DW() + '، مرتبة بترتيب ورودها' : 'الأسماء والنظريات الواردة في هذه الوحدة') + DG(' كما عرضتها ', ' كما عرضها ') + DW() + '، دون إضافة تواريخ أو معلومات من خارجها.') + figTable(list) +
   (u.isAll ? '<p class="tbl-note">' + esc(C.figNoteShort || '') + ' للبحث بالاسم والتصفية بالوحدة استخدم صفحة «الأعلام والنظريات» العامة.</p><div class="actions"><button onclick="M.go(\'#figures\')">البحث في الأعلام</button></div>' : `<div class="actions"><button onclick="M.go('#figures')">كل الأعلام في المقرر</button></div>`) + foot();
}
let figF = { unit: 'all', q: '', sort: 'unit' };
function figuresView() {
  const all = allFigures();
  const filt = () => { const r = all.filter(f => (UF === 'all' || f.unit === UF) && (!figF.q || (f.name + f.idea + f.explain + f.field).includes(figF.q))); return figF.sort === 'name' ? r.slice().sort((a, b) => a.name.localeCompare(b.name, 'ar')) : r; };
  const list = filt();
  $('#main').innerHTML = head(UF === 'all' ? 'المقرر كله' : U[UF].name, 'الأعلام والنظريات', 'جدول بالأعلام والنظريات التي وردت في ' + DW() + ' فعلًا: اسم العلم، ونظريته أو فكرته، وسياق ورودها، وشرح مركز، والوحدة والصفحة. لم تُضف تواريخ أو معلومات من خارج ' + DW() + '؛ وما ورد من تواريخ فهو كما في ' + DW() + '.') +
  `<div class="fig-tools">
   <input type="search" aria-label="ابحث باسم العلم أو النظرية" placeholder="ابحث باسم العلم أو النظرية…" value="${esc(figF.q)}" oninput="M.figSet('q',this.value)">
   <div class="seg" role="group" aria-label="ترتيب الجدول"><button class="${figF.sort === 'unit' ? 'on' : ''}" aria-pressed="${figF.sort === 'unit'}" onclick="M.figSet('sort','unit')">حسب الوحدة</button><button class="${figF.sort === 'name' ? 'on' : ''}" aria-pressed="${figF.sort === 'name'}" onclick="M.figSet('sort','name')">حسب الاسم</button></div></div>
  <p class="small fig-count" id="figCount" aria-live="polite">${figCount(list.length, all.length)}</p>${figTable(list)}
  ${C.figNote ? `<p class="tbl-note">${esc(C.figNote)}</p>` : ''}` + foot();
  M._figFilter = filt;
}

/* ---------- الخلاصة ---------- */
const sumNodes = t => t.brief ? t.brief.items : t.nodes;
const sumKinds = t => t.kind ? [t.kind] : [...new Set(sumNodes(t).map(n => nKind(t, n)).filter(Boolean))];
function ladderHtml(u, t, x, kind) {
  const ps = [...new Set(x.steps.flatMap(s => s[4] ? [s[3], s[4]] : [s[3]]))], one = ps.length === 1, pyr = x.kind === 'pyramid';
  const grouped = x.steps.some((s, i) => i && s[1] && s[1] === x.steps[i - 1][1]), gHead = i => grouped && (!i || x.steps[i][1] !== x.steps[i - 1][1]);   // وسم تشترك فيه درجات متتالية (قبل الدرس، أثناءه) يصير عنوانًا فوقها
  return `<figure class="lad${pyr ? ' lad-pyr' : ''}" style="--u:${unitTone(u.isAll ? U[t.unitId] : u)}"><figcaption>${kChip(kind)}<strong>${esc(x.title)}</strong> <span class="node-page">(ص ${ps.length > 2 ? AR(Math.min(...ps)) + '–' + AR(Math.max(...ps)) : ps.map(AR).join('، ')})</span>${pyr ? `<span class="small lad-src">${DG('رسمته', 'رسمه')} ${DW()} هرمًا، والترقيم من القاعدة إلى القمة.</span>` : ''}${x.intro ? `<span class="small lad-src">${esc(x.intro)}</span>` : ''}</figcaption>
  <ol class="ladder" role="list"${x.start ? ` start="${x.start}"` : ''}>${x.steps.map((s, i) => `<li class="lad-step${gHead(i) ? ' has-g' : ''}">${gHead(i) ? `<div class="lad-g">${esc(s[1])}</div>` : ''}<span class="lad-n">${AR(i + (x.start || 1))}</span><div class="lad-body"><strong>${esc(s[0])}</strong>${s[1] && !grouped ? ` <span class="lad-tag">${esc(s[1])}</span>` : ''}${one ? '' : ` <span class="node-page">(ص ${AR(s[3])}${s[4] ? '–' + AR(s[4]) : ''})</span>`}${s[2] ? `<p>${esc(s[2])}</p>` : ''}</div></li>`).join('')}</ol></figure>`;
}
/* عناصر المحور في الخلاصة؛ ويحل السلّم محل العناصر التي في rep، وما بقي من فروعها يُنسب إلى أصله */
function sumList(u, t) {
  const nodes = sumNodes(t), L = t.ladders || [], gone = new Set(L.flatMap(x => (x.rep || []).map(r => r[0])));
  const at = x => x.rep ? x.rep[0][0] : x.after ? x.after[0] + .5 : -1;
  const lad = i => L.filter(x => at(x) === i).map(x => ladderHtml(u, t, x, x.rep && !t.kind ? nKind(t, nodes[at(x)]) : null)).join('');
  const cut = (i, s) => L.filter(x => x.cut && x.after[0] === i).reduce((v, x) => v.replace(x.cut, ''), s);
  return lad(-1) + nodes.map((n, i) => {
    const pi = nodes.indexOf(nParent(nodes, i)), up = gone.has(pi) ? `<span class="under-l">فرع من «${esc(nodes[pi][0])}»</span> ` : '';
    return lad(i) + (gone.has(i) ? '' : `<div class="lvn lv${nLv(n)}">${nMark(n)}<p>${up}${kChip(nKind(t, n))}<strong>${esc(n[0])}:</strong> ${esc(cut(i, n[1]))} <span class="node-page">(ص ${nPage(n)})</span></p></div>`) + lad(i + .5);
  }).join('');
}
function summaryBlocks(u, hl) {
  const tabs = u.briefTables ? u.comparisons.filter(c => u.briefTables.includes(c.id)) : u.comparisons;
  const hidden = u.comparisons.length - tabs.length;
  return `${u.note ? `<div class="note">${esc(u.note)}</div>` : ''}
  ${u.topics.map(t => `<section class="panel${t.kind ? ' kinded' : ''}"${t.kind ? ` data-k="${t.kind}"` : ''}><div class="small khead">ص ${tPages(t)}${sumKinds(t).map(kChip).join('')}</div>${tPath(t)}<${hl}>${esc(t.title)}</${hl}><p>${esc(t.brief ? t.brief.intro : t.intro)}</p><div class="lvlist">${sumList(u, t)}</div><p class="small">مفتاح الاسترجاع: ${esc(t.brief ? t.brief.key : t.key)}</p>${srcBtn(t.from)}</section>`).join('')}
  ${tabs.length ? `<div class="sectionhead"><${hl}>جداول المقارنة${hl === 'h3' ? ' · ' + u.name : ''}</${hl}></div>` : ''}
  ${tabs.map(c => `<h3 style="margin-top:18px">${esc(c.title)} <span class="small">(${esc(c.ref)})</span> ${kChip(c.kind)}</h3>${tableHtml(c)}${c.note ? `<p class="tbl-note">${esc(c.note)}</p>` : ''}`).join('')}
  ${hidden ? `<p class="small brief-more">${hidden === 1 ? 'جدول مقارنة آخر' : hidden === 2 ? 'جدولا مقارنة آخران' : AR(hidden) + (hidden <= 10 ? ' جداول مقارنة أخرى' : ' جدول مقارنة آخر')} في هذه الوحدة تجدها في صفحة <button class="row-link" onclick="M.go('#unit-${u.id}-compare')">المقارنات</button>.</p>` : ''}`;
}
/* الوحدات المفتوحة في خلاصة المقرر تُحفظ للكتاب؛ وعند الطباعة تُفتح كلها ويُرفع الوضع الليلي، ثم يعود الأمران كما كانا */
const sumOpen = () => store.get('sumOpen', []) || [];
const sumAllLabel = () => UNITS.every(x => sumOpen().includes(x.id)) ? 'اطوِ الكل' : 'افتح الكل';
let printing = null;
let nightWas = null;
window.addEventListener('beforeprint', () => { if (printing) return; nightWas = document.documentElement.getAttribute('data-night-mode'); document.documentElement.removeAttribute('data-night-mode'); printing = [...document.querySelectorAll('details.sum-unit:not([open])')]; printing.forEach(d => { d.open = true; }); });
window.addEventListener('afterprint', () => { const p = printing || []; if (nightWas !== null) document.documentElement.setAttribute('data-night-mode', nightWas); nightWas = null; p.forEach(d => { d.open = false; }); setTimeout(() => { printing = null; }, 100); });
function summaryView(u) {
  $('#main').innerHTML = `<div class="print-head">مسار · ${esc(C.title)} — ${u.isAll ? 'المقرر كاملًا' : u.name + ': ' + esc(u.title)} · ${esc(C.reference)} ص ${pagesOf(u)}</div>` +
  head('مراجعة قبل الاختبار', 'خلاصة ' + (u.isAll ? 'المقرر' : u.name), (u.isAll ? 'خلاصات ' + allUnitsGen() + ' متتابعة بترتيب ' + DW() + '. ' : '') + 'مرّ على المحاور جميعها، ثم أغلق الشرح واختبر قدرتك على استحضار العناوين والأفكار. الخلاصة تحتفظ بالشروط والقيود كما وردت.') +
  `<div class="toolbar">${FRAMED ? '' : `<button class="has-ic" onclick="M.print()">${ic('print')}طباعة الخلاصة</button>`}<button class="primary" ${unitStats(u.id).wrong ? '' : 'disabled'} onclick="M.practiceWrong('${u.id}')">راجع أخطائي في الأسئلة</button></div>
  ${FRAMED ? '<p class="small print-hint">الطباعة غير متاحة داخل هذا العرض المضمَّن. للطباعة شغّل الموقع من ملفاته أو افتحه في نافذة مستقلة؛ الخلاصة مهيأة للطباعة.</p>' : ''}<p id="printHint" class="small print-hint" hidden>إن لم تظهر نافذة الطباعة، استخدم Ctrl+P على الحاسوب، أو قائمة المتصفح ثم «طباعة» على الهاتف.</p>
  ${(u.isAll ? UNITS : [u]).some(x => x.topics.some(t => t.brief)) ? `<div class="note brief-note">هذه خلاصة مختصرة لأصول ${DW()}: ${DG("عناوينها ومفاهيمها","عناوينه ومفاهيمه")} الرئيسية دون التفصيلات والأمثلة. والتفصيلات في <button class="row-link" onclick="M.go('#unit-${u.id}-maps')">خرائط المفاهيم</button> و<button class="row-link" onclick="M.go('#unit-${u.id}-compare')">المقارنات</button>.</div>` : ''}
  ${kLegend(u)}
  ${u.isAll ? `<nav class="panel sum-nav" aria-label="الانتقال إلى وحدة"><strong>انتقل إلى:</strong><span class="sum-go">${UNITS.map(x => `<button type="button" aria-label="${x.name}: ${esc(x.title)}" title="${x.name}: ${esc(x.title)}" onclick="M.sumGo('${x.id}')">${uNum(x)}</button>`).join('')}</span><button type="button" class="sum-all" onclick="M.sumAll()">${sumAllLabel()}</button></nav>` +
    UNITS.map(x => `<details id="sum-${x.id}" class="sum-unit" style="--u:${unitTone(x)}"${sumOpen().includes(x.id) ? ' open' : ''} ontoggle="M.sumFold('${x.id}',this.open)"><summary>${uNum(x)}<h2>${x.name}: ${esc(x.title)}</h2><span class="small">ص ${pagesOf(x)}</span></summary><div class="sum-body">${summaryBlocks(x, 'h3')}</div></details>`).join('')
  : summaryBlocks(u, 'h2')}` + foot();
}

/* ---------- عارض المصدر ---------- */
let srcPage = 1;
/* الصفحات المتاحة صورًا: من firstPage إلى pageCount، عدا ما في missingPages ([{from,to,note}]) */
const missingOf = p => (C.missingPages || []).find(m => p >= m.from && p <= m.to);
const pageList = () => { const a = []; for (let p = C.firstPage || 1; p <= C.pageCount; p++) if (!missingOf(p)) a.push(p); return a; };
function source(p) {
  const L = pageList(), lo = L[0], hi = L[L.length - 1];
  srcPage = Math.max(lo, Math.min(hi, p | 0));
  const d = $('#sourceDialog'), img = $('#sourceImage'), miss = missingOf(srcPage);
  $('#sourceTitle').textContent = DW() + ' · ص ' + AR(srcPage);
  $('#sourceNote').textContent = 'صورة الصفحة ' + AR(srcPage) + ' من ' + DW() + (C.pageNote ? '.' : ' (رقم الصفحة المطبوع مطابق لرقمها في ملف PDF).');
  $('#sourceMissing').hidden = true; img.hidden = false; img.classList.remove('zoom');
  img.alt = 'صفحة ' + AR(srcPage) + ' من ' + C.reference + (C.anon ? '' : ' لـ' + C.author);
  img.onerror = () => { $('#sourceMissing').hidden = false; img.hidden = true; };
  if (miss) { $('#sourceMissing').textContent = miss.note; $('#sourceMissing').hidden = false; img.hidden = true; img.removeAttribute('src'); }
  else { $('#sourceMissing').textContent = 'صورة هذه الصفحة غير متاحة في هذه النسخة؛ راجع الصفحة نفسها في ' + DW() + DG(' المطبوعة', ' المطبوع') + ' أو ملف PDF.'; img.src = BOOK.dir + 'pages/p-' + String(srcPage).padStart(2, '0') + '.webp'; }
  $('#srcPrev').disabled = srcPage <= lo; $('#srcNext').disabled = srcPage >= hi;
  if (!d.open) d.showModal();
}
function stepPage(dir) { const L = pageList(), i = L.indexOf(srcPage); source(i < 0 ? srcPage + dir : L[Math.max(0, Math.min(L.length - 1, i + dir))]); }

/* ---------- نافذة الوحدات ---------- */

/* ---------- الوضع الليلي ---------- */
function paintNight() {
  const on = document.documentElement.getAttribute('data-night-mode') === 'true';
  $('#nightBtn').setAttribute('aria-checked', String(on));
  $('#nightTrack').classList.toggle('is-on', on);
  $('#nightGlyph').innerHTML = ic(on ? 'moon' : 'sun', '');
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', on ? '#0B132B' : '#1B2A4A');
}

/* ---------- واجهة الأوامر ---------- */
window.M = {
  toggleActs() { actsOpen = !actsOpen; renderAside(); const t = document.querySelector('.acts-toggle'); if (t) t.focus(); },
  reviewToday() { if (BOOK && dueQs(QS).length) M.practiceDue('all'); else go('#unit-all-home'); },
  drSel(uid, kind, i) { const k = kind + ':' + uid; DRI[k] = +i; store.set('drI:' + k, +i); rerender(); drFocus('#drt'); },
  drStep(uid, kind, d) { const k = kind + ':' + uid, n = exOf(uid, kind).length; DRI[k] = Math.max(0, Math.min(n - 1, (DRI[k] || 0) + d)); store.set('drI:' + k, DRI[k]); render(true); drFocus('#drt'); },
  drMove(id, pos, d) {
    const x = EXI[id], st = drState(x), j = pos + d; if (st.checked || j < 0 || j >= st.order.length) return;
    [st.order[pos], st.order[j]] = [st.order[j], st.order[pos]]; rerender();
    const b = document.querySelector(`[data-mv="${j}:${d}"]:not([disabled])`) || document.querySelector(`[data-mv="${j}:${-d}"]`); if (b) b.focus();
    const l = document.getElementById('drlive'); if (l) l.textContent = '«' + x.items[st.order[j]] + '» الآن في الموضع ' + AR(j + 1);
  },
  drPick(id, i, v) { const st = drState(EXI[id]); if (st.checked) return; if (v === '') delete st.picks[i]; else st.picks[i] = +v; rerender(); drFocus('#m-' + id + '-' + i); },
  drCheck(id) {
    const x = EXI[id], st = drState(x), total = drTotal(x); if (x.type === 'match' && Object.keys(st.picks).length < total) return;
    st.checked = true; const sc = drScore(x, st), all = store.get('drills', {}) || {}, p = all[x.id] && all[x.id].total === total ? all[x.id] : null;
    all[x.id] = { last: sc, best: Math.max(sc, p ? p.best : 0), total, n: (p ? p.n : 0) + 1, t: Date.now() }; store.set('drills', all);
    rerender(); drFocus('#drfb');
  },
  drReset(id) { drState(EXI[id], true); rerender(); drFocus('#drt'); },
  toggleSide() { const c = !document.body.classList.contains('side-collapsed'); setSidePref(c); applySide(c); },
  go, source,
  stepPage(d) { stepPage(d); },
  openBook(id) { go('#b/' + id + '/course'); },
  setSkip(v) { G.set('skipWelcome', !!v); },
  toggleNight() { const on = document.documentElement.getAttribute('data-night-mode') !== 'true'; if (on) document.documentElement.setAttribute('data-night-mode', 'true'); else document.documentElement.removeAttribute('data-night-mode'); G.set('night', on); paintNight(); },
  pick(qid, i) { picks[qid] = i; const card = document.getElementById('qcard'); if (!card) return; card.querySelectorAll('.quiz-option').forEach((l, k) => l.classList.toggle('chosen', k === i)); const b = document.getElementById('checkBtn'); if (b) { b.disabled = false; const h = b.nextElementSibling; if (h && h.classList.contains('small')) h.remove(); } },
  setMode(key, m) { const s = ps(key); s.mode = m; savePs(key, s); rerender(); },
  checkRound(key) { const s = ps(key), r = s.round, id = r.ids[r.i], q = Q[id], c = picks[id]; if (c == null) return; record(q, c); r.res[id] = c === q.correct; r.pick = r.pick || {}; r.pick[id] = c; delete picks[id]; savePs(key, s); rerender(); const f = document.querySelector('.quiz-feedback'); if (f) f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
  roundStep(key, d) { const s = ps(key); s.round.i = Math.max(0, Math.min(s.round.ids.length - 1, s.round.i + d)); savePs(key, s); rerender(); const c = document.getElementById('qcard'); if (c) c.scrollIntoView({ block: 'start', behavior: 'smooth' }); },
  roundEnd(key) { const s = ps(key); s.round.done = true; savePs(key, s); rerender(); },
  newRound(key) { const s = ps(key); s.round = null; savePs(key, s); rerender(); },
  retryWrongRound(key) { const s = ps(key), r = s.round; const wrong = r.ids.filter(id => r.res[id] === false); s.round = { ids: wrong, i: 0, res: {}, done: false, sig: r.sig, kind: r.kind }; savePs(key, s); rerender(); },
  reviewOne(key, id) { const s = ps(key); s.mode = 'free'; s.cur = id; s.status = 'all'; s.topic = 'all'; savePs(key, s); if (key === 'bank') { const b = bankState(); b.status = 'all'; b.view = 'practice'; store.set('bank', b); } rerender(); },
  checkFree(key, qid) { const c = picks[qid]; if (c == null) return; record(Q[qid], c); delete picks[qid]; delete picks['re:' + qid]; const s = ps(key); s.cur = qid; savePs(key, s); rerender(); const f = document.querySelector('.quiz-feedback'); if (f) f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
  freeStep(key, i) { const pool = key === 'bank' ? bankPool(bankState()) : unitPracticeCtx(U[key]).pool; const s = ps(key); if (pool[i]) s.cur = pool[i].id; savePs(key, s); rerender(); const c = document.getElementById('qcard'); if (c) c.scrollIntoView({ block: 'start', behavior: 'smooth' }); },
  freeRandom(key) { const pool = key === 'bank' ? bankPool(bankState()) : unitPracticeCtx(U[key]).pool; const s = ps(key); const others = pool.filter(q => q.id !== s.cur); if (others.length) s.cur = others[Math.floor(Math.random() * others.length)].id; savePs(key, s); rerender(); },
  retryQ(qid) { picks['re:' + qid] = true; delete picks[qid]; rerender(); },
  setFilter(key, f, v) { const s = ps(key); s[f] = v; s.cur = null; savePs(key, s); rerender(); },
  resetFilters(key) { if (key === 'bank') { UF = 'all'; store.set('uf', 'all'); store.set('bank', Object.assign(bankState(), { unit: 'all', cat: 'all', status: 'all' })); } else { const s = ps(key); s.topic = 'all'; s.status = 'all'; savePs(key, s); } rerender(); },
  practiceDue(uid) { const ids = dueQs(unitQs(uid)).slice(0, SRS_SESSION).map(q => q.id); if (!ids.length) { rerender(); return; } const s = ps(uid); s.mode = 'round'; s.round = { ids, i: 0, res: {}, done: false, kind: 'due' }; savePs(uid, s); go('#unit-' + uid + '-practice'); },
  reviewDue(id) { pendingDue = id; go('#b/' + id + '/unit-all-home'); },
  startPractice(uid, fresh) { const s = ps(uid); s.mode = 'round'; if (fresh || (s.round && s.round.done)) s.round = null; savePs(uid, s); go('#unit-' + uid + '-practice'); },
  practiceWrong(uid) { const s = ps(uid); s.mode = 'free'; s.status = 'wrong'; s.topic = 'all'; s.cur = null; savePs(uid, s); go('#unit-' + uid + '-practice'); },
  practiceTopic(uid, ti) { const s = ps(uid); s.mode = 'free'; s.topic = String(ti); s.status = 'all'; s.cur = null; savePs(uid, s); go('#unit-' + uid + '-practice'); },
  openMapQ(qid) { const q = Q[qid], t = U[q.unit].topics[q.topic]; if (R.mode === 'unit' && R.unit === 'all') { mapState = { unit: 'all', topic: ALL.topics.indexOf(t), branch: -1 }; go('#unit-all-maps'); } else M.openMap(q.unit, q.topic); },
  openMapUnit(uid) { mapState = { unit: 'all', topic: ALL.topics.indexOf(U[uid].topics[0]), branch: -1 }; go('#unit-all-maps'); },
  openMap(uid, ti) { mapState = { unit: uid, topic: ti, branch: -1 }; go('#unit-' + uid + '-maps'); },
  mapTopic(i) { mapState.topic = i; mapState.branch = -1; rerender(); },
  mapBranch(i) { mapState.branch = i; rerender(); const d = document.getElementById('branchdetail'); if (d) { d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); d.focus({ preventScroll: true }); } },
  cmp(uid, id) { cmpState[uid] = id; rerender(); },
  bankSet(k, v) { const b = bankState(); b[k] = v; store.set('bank', b); const s = ps('bank'); if (k !== 'view') { s.cur = null; } savePs('bank', s); rerender(); },
  figSet(k, v) { figF[k] = v; if (k === 'q') { const list = M._figFilter(); $('#figBody').innerHTML = figRows(list); $('#figCount').textContent = figCount(list.length, allFigures().length); } else rerender(); },
  sumFold(id, on) { if (printing) return; const o = sumOpen().filter(x => x !== id); if (on) o.push(id); store.set('sumOpen', o); const b = document.querySelector('.sum-all'); if (b) b.textContent = sumAllLabel(); },
  sumGo(id) { const d = document.getElementById('sum-' + id); d.open = true; d.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); d.querySelector('summary').focus({ preventScroll: true }); },
  sumAll() { const all = [...document.querySelectorAll('details.sum-unit')], on = !all.every(d => d.open); all.forEach(d => { d.open = on; }); },
  print() { try { window.print(); } catch (e) { $('#printHint').hidden = false; } setTimeout(() => { const h = $('#printHint'); if (h) h.hidden = false; }, 600); },
  openActs() { go('#unit-' + UF + '-home'); },
  togglePin() { let f = store.get('favs', []); f = f.includes(UF) ? f.filter(x => x !== UF) : f.concat(UF); store.set('favs', f); rerender(); drFocus('.pin-btn'); },
  examStartOne() { startExam(UF, [UF], unitQs(UF).length); rerender(); },
  setScope(v) {
    if (R.mode === 'unit') { const tab = tabsFor(U[v]).some(t => t[0] === R.tab) ? R.tab : 'home'; scopeFocus = true; go('#unit-' + v + '-' + tab); return; }
    UF = v; store.set('uf', v); rerender(); focusScope();
  },
  examStartAll() { const sel = store.get('mockSel', { units: UNITS.map(u => u.id), count: 20 }); if (!sel.units.length) return; startExam('all', UNITS.map(u => u.id).filter(id => sel.units.includes(id)), sel.count); rerender(); },
  mockUnit(id, on) { const sel = store.get('mockSel', { units: UNITS.map(u => u.id), count: 20 }); sel.units = on ? [...new Set(sel.units.concat(id))] : sel.units.filter(x => x !== id); store.set('mockSel', sel); rerender(); },
  mockPreset(i) { const p = C.examPresets[i], sel = store.get('mockSel', { units: UNITS.map(u => u.id), count: 20 }); sel.units = p.units.filter(id => U[id]); store.set('mockSel', sel); rerender(); },
  mockCount(c) { const sel = store.get('mockSel', { units: UNITS.map(u => u.id), count: 20 }); sel.count = c; store.set('mockSel', sel); },
  examPick(scope, i) { const e = store.get('exam:' + scope); if (!e || e.submitted) return; if (Date.now() >= e.end) { finishExam(e, true); rerender(); return; } e.ans[e.ids[e.cur]] = i; store.set('exam:' + scope, e); rerender(); },
  examClear(scope) { const e = store.get('exam:' + scope); delete e.ans[e.ids[e.cur]]; store.set('exam:' + scope, e); rerender(); },
  examGo(scope, i) { const e = store.get('exam:' + scope); e.cur = Math.max(0, Math.min(e.ids.length - 1, i)); store.set('exam:' + scope, e); rerender(); },
  examConfirm(scope, on) { const e = store.get('exam:' + scope); e.confirm = on; store.set('exam:' + scope, e); rerender(); if (on) { const c = document.querySelector('.confirm'); if (c) { c.scrollIntoView({ block: 'center', behavior: 'smooth' }); } } },
  examSubmit(scope) { const e = store.get('exam:' + scope); finishExam(e, false); render(true); },
  examFilter(scope, f) { const e = store.get('exam:' + scope); e.reviewFilter = f; store.set('exam:' + scope, e); rerender(); },
  examReviewUnit(scope, uid) { const e = store.get('exam:' + scope); e.reviewUnit = uid; store.set('exam:' + scope, e); rerender(); },
  examRetry(scope) { const e = store.get('exam:' + scope); startExam(scope, e.units, e.ids.length); render(true); },
  examNew(scope) { store.del('exam:' + scope); render(true); },
  askReset() { $('#resetBox').innerHTML = `<div class="panel confirm" style="margin:0;width:100%"><p>سيُمسح تقدمك وإجاباتك ونتائج التمارين ومحاولات الاختبار في «${esc(C.title)}» ${byA(C)} في هذا المتصفح، ويبقى تقدمك في الكتب الأخرى. لا يمكن التراجع.</p><div class="actions" style="margin-bottom:0"><button class="primary" onclick="M.doReset()">نعم، امسح التقدم</button><button onclick="M.go('#about')">إلغاء</button></div></div>`; },
  doReset() {   // يمسح تقدم الكتاب المفتوح وحده؛ الكتب الأخرى والإعدادات العامة باقية
    Object.keys(MEM).filter(k => ownKey(BOOK, k)).forEach(k => delete MEM[k]);
    try { lsKeys().filter(k => ownKey(BOOK, k) && k !== NS + 'qver').forEach(k => localStorage.removeItem(k)); } catch (e) { }
    answers = {}; picks = {}; for (const k in DR) delete DR[k]; for (const k in DRI) delete DRI[k]; render(true); }
};

/* ---------- البدء ---------- */
(function initNight() {
  // إن لم يختر الطالب وضعًا بعد، يتبع الموقع وضع النظام أو الواجهة المضيفة
  const pref = G.get('night', null);
  const sys = () => document.documentElement.getAttribute('data-theme') === 'dark' || (!document.documentElement.getAttribute('data-theme') && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  const apply = on => { if (on) document.documentElement.setAttribute('data-night-mode', 'true'); else document.documentElement.removeAttribute('data-night-mode'); };
  apply(pref === null ? sys() : pref === true);
  if (pref === null && window.matchMedia) { try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (G.get('night', null) === null) { apply(sys()); paintNight(); } }); } catch (e) { } }
})();
paintNight();
document.addEventListener('keydown', e => { if (e.key === 'Escape') { /* dialogs close natively */ } });
render(true);
})();

/* قائمة محاور منسدلة مخصّصة: تُبرز البند المختار وتنتقل عند تغييره.
   الـ<select> الأصلي يبقى مخفيًّا ويحمل نفس onchange، فلا يتغير منطق الكتب. */
(function topicMenus() {
  const upgrade = sel => {
    if (sel.dataset.upgraded) return;
    sel.dataset.upgraded = '1';
    const wrap = document.createElement('div');
    wrap.className = 'lb-wrap';
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add('lb-native');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lb-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', sel.getAttribute('aria-label') || 'اختيار');
    const list = document.createElement('ul');
    list.className = 'lb-list';
    list.setAttribute('role', 'listbox');
    list.hidden = true;
    wrap.append(btn, list);
    const rich = sel.id === 'scopeSel';   // قائمة الوحدات: رقم الوحدة في دائرة بلونها، ثم عنوانها
    if (rich) { btn.id = 'scopeBtn'; list.id = 'scopeList'; list.setAttribute('aria-label', 'الوحدة'); btn.setAttribute('aria-controls', 'scopeList'); wrap.classList.add('lb-units'); }
    const richInto = (el, opt) => {
      const num = document.createElement('span'), txt = document.createElement('span');
      num.className = 'un' + (opt.value === 'all' ? ' un-all' : ''); num.textContent = opt.dataset.n; num.style.setProperty('--u', opt.dataset.c); num.setAttribute('aria-hidden', 'true');
      txt.className = 'lb-t'; txt.textContent = opt.dataset.l;
      el.replaceChildren(num, txt);
      if (opt.dataset.pin) { const st = document.createElement('span'); st.className = 'lb-pin'; st.textContent = '★'; st.setAttribute('aria-hidden', 'true'); el.append(st); }
      el.setAttribute('aria-label', (el === btn ? 'الوحدة المختارة: ' : '') + opt.text.replace(/^● /, '').replace(/^★ /, 'مثبّتة، '));
    };
    const selectedText = () => (sel.options[sel.selectedIndex] || {}).text || '';
    const paint = () => { if (rich) richInto(btn, sel.options[sel.selectedIndex]); else btn.textContent = selectedText(); };
    const build = () => {
      list.innerHTML = '';
      const add = (opt, grp) => {
        const li = document.createElement('li');
        li.setAttribute('role', 'option');
        li.tabIndex = -1;
        li.dataset.value = opt.value;
        const on = opt.value === sel.value;
        li.setAttribute('aria-selected', on ? 'true' : 'false');
        li.className = on ? 'is-current' : '';
        if (rich) richInto(li, opt); else li.textContent = opt.text;
        if (grp) li.classList.add('in-group');
        li.addEventListener('click', () => choose(opt.value));
        li.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(opt.value); }
          if (e.key === 'ArrowDown') { e.preventDefault(); (li.nextElementSibling && focusOpt(li.nextElementSibling)); }
          if (e.key === 'ArrowUp') { e.preventDefault(); (li.previousElementSibling && focusOpt(li.previousElementSibling)); }
          if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); const all = list.querySelectorAll('[role="option"]'); focusOpt(all[e.key === 'Home' ? 0 : all.length - 1]); }
          if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey) {   // البحث بأول حرف
            const all = [...list.querySelectorAll('[role="option"]')], k = all.indexOf(li), hit = all.slice(k + 1).concat(all.slice(0, k)).find(o => (o.querySelector('.lb-t') || o).textContent.trim().startsWith(e.key));
            if (hit) { e.preventDefault(); focusOpt(hit); }
          }
        });
        list.appendChild(li);
      };
      [...sel.children].forEach(ch => {
        if (ch.tagName === 'OPTGROUP') {
          const h = document.createElement('li');
          h.setAttribute('role', 'presentation');
          h.className = 'lb-group';
          h.textContent = ch.label;
          list.appendChild(h);
          [...ch.children].forEach(o => add(o, true));
        } else if (ch.tagName === 'OPTION') add(ch, false);
      });
    };
    const focusOpt = li => li.focus();
    const open = () => {
      build();
      list.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      const cur = list.querySelector('.is-current');
      if (cur) {
        list.scrollTop = Math.max(0, cur.offsetTop - list.clientHeight / 2 + cur.offsetHeight / 2);
        cur.focus({ preventScroll: true });
      }
    };
    const close = () => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    const choose = value => {
      close();
      if (sel.value !== value) {
        sel.value = value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      btn.focus();
    };
    btn.addEventListener('click', () => (list.hidden ? open() : close()));
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && list.hidden) { e.preventDefault(); open(); }
    });
    wrap.addEventListener('focusout', e => { if (!list.hidden && e.relatedTarget && !wrap.contains(e.relatedTarget)) close(); });
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); close(); btn.focus(); } });
    wrap.closeList = close;
    paint();
    // بعد أي تغيير من خارج القائمة نحدّث النص المعروض
    sel.addEventListener('change', paint);
  };
  document.addEventListener('click', e => document.querySelectorAll('.lb-wrap').forEach(w => { if (w.closeList && !w.contains(e.target)) w.closeList(); }));   // مستمع واحد لكل القوائم
  const scan = () => document.querySelectorAll('select.topic-pick:not([data-upgraded]),#scopeSel:not([data-upgraded])').forEach(upgrade);
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  scan();
})();

