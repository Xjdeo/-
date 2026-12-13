/* مسار النظريات — واجهة خفيفة بلا إطار عمل.
   المسارات: #library، #about، #b/<كتاب>، #b/<كتاب>/<نظرية|all>/<نشاط> (والرابط القديم #b/<كتاب>/bank يُحوَّل إلى #b/<كتاب>/all/bank)
   كل نص تعليمي في books/<id>/data/book.js، ولا يُكتب في هذا الملف. */
(function () {
  'use strict';
  var MT = window.MT || { books: {}, library: [] };
  var main = document.getElementById('main');
  var side = document.getElementById('side');

  /* ———— أدوات ———— */
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function ar(x) { return String(x).replace(/[0-9]/g, function (d) { return AR[d]; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function h(s) { return esc(ar(s == null ? '' : s)); }
  function pg(p) { return 'ص ' + ar(p); }
  function range(a, b) { return a === b ? pg(a) : 'ص ' + ar(a) + '⁠–⁠' + ar(b); }
  function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }
  function icon(n) { return '<svg class="ic" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function src(p) { return p ? '<button class="sourcebtn" data-act="src" data-p="' + p + '" title="راجع الأصل">' + pg(p) + '</button>' : ''; }
  function srcs(list) { var seen = {}; return list.filter(function (p) { if (!p || seen[p]) return false; seen[p] = 1; return true; }).map(src).join(' '); }
  var LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح', 'ط', 'ي'];   // بالترتيب الأبجدي؛ ولمواقف غاردنر ثمانية بدائل
  function countWord(n, one, two, few, many) { return n === 1 ? one : n === 2 ? two : (n >= 3 && n <= 10 ? ar(n) + ' ' + few : ar(n) + ' ' + many); }
  // كلمة المصدر في الكتاب المفتوح (meta.srcWord): «المذكرة» افتراضًا، و«الكتاب» في «نظريات الذكاء»؛ وswV يختار الفعل بحسب تأنيثها
  function SW() { return (B && B.srcWord) || 'المذكرة'; }
  function swV(fem, masc) { return /ة$/.test(SW()) ? fem : masc; }
  // «النظريات العشر» و«النظريات الإحدى عشرة» بحسب عدد نظريات الكتاب
  var ALLW = { 3: 'الثلاث', 4: 'الأربع', 5: 'الخمس', 6: 'الست', 7: 'السبع', 8: 'الثماني', 9: 'التسع', 10: 'العشر', 11: 'الإحدى عشرة', 12: 'الاثنتا عشرة' };
  function allTheoriesWord(n) { return n === 2 ? 'النظريتان' : ALLW[n] ? 'النظريات ' + ALLW[n] : 'النظريات كلها'; }

  /* ———— القوائم المنسدلة: عناصرها مرقمة، والمختار ذهبي بعلامة صح تنتقل إليه عند كل اختيار ———— */
  // o: { chg: مفتاح في CHG، data: سمات data-*، label، value، placeholder، disabled،
  //      items: [{ v، label، n (رقم ثابت، وإلا رُقّمت بالترتيب)، hue، all (خيار «الكل» بلا رقم)، disabled، note }] }
  var DDN = 0, DDOPEN = null;
  var DDOK = '<svg class="dd-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.2 12.3 2.6 2.6 5-5.4"/></svg>';
  function ddMark(it) { return it.all ? '<span class="dd-n all" aria-hidden="true">ك</span>' : '<span class="dd-n' + (it.hue || '') + '" aria-hidden="true">' + h(it.n) + '</span>'; }
  function dd(o) {
    var id = 'dd' + (++DDN), k = 0, cur = null;
    var lis = o.items.map(function (it, i) {
      if (!it.all && it.n == null) it.n = ++k;
      var on = o.value != null && it.v === o.value;
      if (on) cur = it;
      return '<li role="option" id="' + id + 'o' + i + '" class="dd-opt' + (on ? ' on' : '') + (it.all ? ' all' : '') + (it.disabled ? ' off' : '') + '" data-v="' + esc(it.v) + '" aria-selected="' + on + '"' + (it.disabled ? ' aria-disabled="true"' : '') + '>' +
        ddMark(it) + '<span class="dd-l">' + h(it.label) + (it.note ? '<span class="small"> ' + h(it.note) + '</span>' : '') + '</span>' + DDOK + '</li>';
    }).join('');
    var data = Object.keys(o.data || {}).map(function (a) { return ' data-' + a + '="' + esc(o.data[a]) + '"'; }).join('');
    return '<div class="dd" data-dd="' + o.chg + '"' + data + '>' +
      '<button type="button" class="dd-btn" aria-haspopup="listbox" aria-expanded="false" aria-controls="' + id + 'l" aria-label="' + esc(ar(o.label + '، ' + (cur ? (cur.all ? '' : cur.n + '. ') + cur.label : 'لم تختر بعد'))) + '"' + (o.disabled ? ' disabled' : '') + '>' +
      (cur ? ddMark(cur) + '<span class="dd-cur">' + h(cur.label) + '</span>' : '<span class="dd-ph">' + h(o.placeholder || 'اختر…') + '</span>') + icon('down') + '</button>' +
      '<ul class="dd-list" id="' + id + 'l" role="listbox" tabindex="-1" aria-label="' + esc(o.label) + '" hidden>' + lis + '</ul></div>';
  }
  function ddOpts(d, enabledOnly) { return [].filter.call(d.querySelectorAll('.dd-opt'), function (x) { return !enabledOnly || !x.classList.contains('off'); }); }
  function ddActive(d, li) {
    ddOpts(d).forEach(function (x) { x.classList.toggle('act', x === li); });
    if (li) { d.querySelector('.dd-list').setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); }
  }
  function ddClose(d, focusBtn) {
    if (!d) return;
    var b = d.querySelector('.dd-btn');
    d.querySelector('.dd-list').hidden = true;
    d.classList.remove('open', 'up', 'end');
    b.setAttribute('aria-expanded', 'false');
    if (DDOPEN === d) DDOPEN = null;
    if (focusBtn) b.focus({ preventScroll: true });
  }
  // تنفتح القائمة تحت زرها، أو فوقه إن ضاق ما تحته
  function ddOpen(d) {
    if (DDOPEN && DDOPEN !== d) ddClose(DDOPEN);
    var b = d.querySelector('.dd-btn'), list = d.querySelector('.dd-list');
    list.hidden = false; list.style.maxHeight = '';
    d.classList.add('open'); d.classList.remove('up');
    b.setAttribute('aria-expanded', 'true');
    var r = b.getBoundingClientRect(), hd = document.querySelector('header'), top = hd ? hd.getBoundingClientRect().bottom : 0;
    var below = window.innerHeight - r.bottom - 14, above = r.top - top - 14, want = Math.min(list.scrollHeight, 380);
    var up = below < want && above > below;
    d.classList.toggle('up', up);
    list.style.maxHeight = Math.max(150, Math.min(380, up ? above : below)) + 'px';
    // القائمة أعرض من زرها إن طالت عناصرها؛ فإن خرجت عن الشاشة ثُبّتت على الطرف الآخر،
    // فإن خرجت من الطرف الآخر (زر ضيق في صف التوصيل على الهاتف) أُزيحت أفقيًا حتى تدخل الشاشة كلها
    d.classList.remove('end'); list.style.transform = '';
    var lr = list.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    if (lr.left < 8 || lr.right > vw - 8) { d.classList.add('end'); lr = list.getBoundingClientRect(); }
    var dx = lr.left < 8 ? 8 - lr.left : lr.right > vw - 8 ? vw - 8 - lr.right : 0;
    if (dx) list.style.transform = 'translateX(' + Math.round(dx) + 'px)';
    DDOPEN = d;
    list.focus({ preventScroll: true });
    ddActive(d, d.querySelector('.dd-opt.on:not(.off)') || ddOpts(d, true)[0]);
  }
  // الاختيار: ينتقل اللون الذهبي وعلامة الصح إلى العنصر الجديد، ثم تنغلق القائمة ويُطبَّق الاختيار
  function ddPick(d, li) {
    if (!li || li.classList.contains('off') || d.classList.contains('busy')) return;
    var prev = d.querySelector('.dd-opt.on');
    if (prev === li) { ddClose(d, true); return; }
    if (prev) { prev.classList.remove('on'); prev.setAttribute('aria-selected', 'false'); }
    li.classList.add('on'); li.setAttribute('aria-selected', 'true');
    d.querySelector('.dd-btn').innerHTML = li.querySelector('.dd-n').outerHTML + '<span class="dd-cur">' + esc(li.querySelector('.dd-l').firstChild.textContent) + '</span>' + icon('down');
    d.classList.add('busy');
    var v = li.getAttribute('data-v'), k = d.getAttribute('data-dd');
    setTimeout(function () {
      ddClose(d, true);
      d.classList.remove('busy');
      d.value = v;
      if (CHG[k]) CHG[k](d);
    }, REDUCED ? 0 : 300);
  }

  /* ———— التخزين (يعمل من الذاكرة إن عُطّل التخزين) ———— */
  var mem = {}, storageOk = true;
  try { localStorage.setItem('mt:test', '1'); localStorage.removeItem('mt:test'); } catch (e) { storageOk = false; }
  var store = {
    get: function (k, d) { try { var v = storageOk ? localStorage.getItem('mt:' + k) : mem[k]; return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { var s = JSON.stringify(v); if (storageOk) { try { localStorage.setItem('mt:' + k, s); return; } catch (e) { storageOk = false; } } mem[k] = s; }
  };

  /* ———— حالة الكتاب ———— */
  var B = null;            // بيانات الكتاب المفتوح
  var TH = {};             // النظريات بالمعرّف
  var QID = {};            // الأسئلة بالمعرّف
  var route = { page: 'library' };

  function bk(k) { return B.id + ':' + k; }
  function bget(k, d) { return store.get(bk(k), d); }
  function bset(k, v) { store.set(bk(k), v); }

  function loadBook(id, cb) {
    if (MT.books[id]) return cb(MT.books[id]);
    var s = document.createElement('script');
    s.src = 'books/' + id + '/data/book.js';
    s.onload = function () { cb(MT.books[id] || null); };
    s.onerror = function () { cb(null); };
    document.head.appendChild(s);
  }
  // حالة الجلسة في الذاكرة مفهرسة بالنطاق أو معرّف النظرية أو السؤال، وهذه تتكرر بين الكتب
  // (all، وinfo-processing وأسئلتها)؛ فتُحفظ لكل كتاب على حدة وتُستعاد عند العودة إليه
  var SESS = {}, SESSID = null;
  function sessSwap(id) {
    if (SESSID === id) return;
    if (SESSID) SESS[SESSID] = { OPENED: OPENED, FOLD: FOLD, MAPSEL: MAPSEL, STMODE: STMODE, WHO: WHO, FMODE: FMODE, QS: QS, PMODE: PMODE, DR: DR, DRILLIDX: DRILLIDX, WH: WH, WHORD: WHORD, BST: BST, BPICK: BPICK, RE: RE };
    var s = SESS[id] || { OPENED: {}, FOLD: {}, MAPSEL: {}, STMODE: {}, WHO: null, FMODE: {}, QS: {}, PMODE: {}, DR: {}, DRILLIDX: {}, WH: { i: null }, WHORD: null, BST: { cat: '', status: '', snap: null }, BPICK: {}, RE: {} };
    OPENED = s.OPENED; FOLD = s.FOLD; MAPSEL = s.MAPSEL; STMODE = s.STMODE; WHO = s.WHO; FMODE = s.FMODE; QS = s.QS; PMODE = s.PMODE;
    DR = s.DR; DRILLIDX = s.DRILLIDX; WH = s.WH; WHORD = s.WHORD; BST = s.BST; BPICK = s.BPICK; RE = s.RE;
    ASKRESET = false; SESSID = id;
  }
  function useBook(b) {
    sessSwap(b.id);
    B = b; TH = {};
    B.theories.forEach(function (t) { TH[t.id] = t; });
    B.questions = B.questions || []; QID = {}; B.questions.forEach(function (q) { QID[q.id] = q; });
    B.exercises = B.exercises || []; B.cases = B.cases || []; B.which = B.which || [];
  }
  function libEntry(id) { for (var i = 0; i < MT.library.length; i++) if (MT.library[i].id === id) return MT.library[i]; return null; }

  /* ———— نطاق النشاط: نظرية واحدة أو كل النظريات ———— */
  function scopeTheories(sc) { return sc === 'all' ? B.theories : (TH[sc] ? [TH[sc]] : []); }
  function inScope(sc, tid) { return sc === 'all' || sc === tid; }
  // سبب خطأ البديل i: تعليل أقرب البدائل في nearWhy، وتعليل كل بديل خاطئ آخر في wrongWhy
  function whyNot(q, i) { return i === q.near ? q.nearWhy : (q.wrongWhy && q.wrongWhy[i]) || ''; }
  function qsOf(sc) { return B.questions.filter(function (q) { return inScope(sc, q.theory); }); }
  function exOf(sc, type) { return B.exercises.filter(function (x) { return inScope(sc, x.theory) && (!type || x.type === type); }); }
  function casesOf(sc) { return B.cases.filter(function (x) { return inScope(sc, x.theory); }); }
  function figsOf(sc) { var a = []; scopeTheories(sc).forEach(function (t) { (t.figures || []).forEach(function (f) { a.push({ f: f, t: t }); }); }); return a; }
  function hasStages(sc) { return scopeTheories(sc).some(function (t) { return t.stages && t.stages.items && t.stages.items.length; }); }

  var TABS = [
    { id: 'card', label: 'بطاقة النظرية', group: 'learn' },
    { id: 'map', label: 'خريطة المفاهيم', group: 'learn' },
    { id: 'stages', label: 'سلّم المراحل', group: 'learn', when: hasStages },
    { id: 'figures', label: 'الأعلام والنظريات', group: 'learn', when: function (sc) { return figsOf(sc).length > 0; } },
    { id: 'table', label: 'الجدول الجامع', group: 'learn', when: function (sc) { return sc === 'all'; } },
    { id: 'bank', label: 'بنك الأسئلة', group: 'train', when: function (sc) { return qsOf(sc).length > 0; } },
    { id: 'cases', label: 'المواقف التطبيقية', group: 'train', when: function (sc) { return casesOf(sc).length > 0; } },
    { id: 'practice', label: 'التدريب والتمارين', group: 'train', when: function (sc) { return qsOf(sc).length + exOf(sc).length > 0; } },
    { id: 'which', label: 'أي نظرية؟', group: 'train', when: function (sc) { return sc === 'all' && B.which.length > 0; } }
  ];
  var GROUPS = [{ id: 'learn', label: 'تعلّم' }, { id: 'train', label: 'تدرّب' }];
  // رمز لكل نشاط؛ الخريطة والأعلام والتدريب برموز مسار نفسها
  var TICON = {
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.6-1.5 1.7-2.3 3-2.3s2.4.8 3 2.3 M14 10h4.5 M14 13.5h4.5"/>',
    map: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4 M6 16v-4h12v4"/>',
    stages: '<path d="M3 20h4v-4h4v-4h4V8h4V4h2 M3 20h18"/>',
    table: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M3 9.5h18 M3 14.5h18 M10 4.5v15"/>',
    figures: '<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
    bank: '<rect x="3.5" y="7" width="13.5" height="13.5" rx="2"/><path d="M7.5 3.5h11a2 2 0 0 1 2 2v11 M7 11.5h6.5 M7 15h6.5 M7 18h3.5"/>',
    cases: '<path d="M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
    practice: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>',
    which: '<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.4a2.4 2.4 0 0 1 4.7.7c0 1.6-2.4 2-2.4 3.6 M12 16.6v.4"/>'
  };
  function ticon(id) { return '<svg class="tic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (TICON[id] || '') + '</svg>'; }
  function tabOk(sc, id) { for (var i = 0; i < TABS.length; i++) if (TABS[i].id === id) return !TABS[i].when || TABS[i].when(sc); return false; }
  function tabLabel(id) { for (var i = 0; i < TABS.length; i++) if (TABS[i].id === id) return TABS[i].label; return ''; }
  function draftNote(kind) {
    var d = B.review && B.review[kind];
    return d ? '<p class="draft-note">' + h(d) + '</p>' : '';
  }

  /* ———— التقدم ———— */
  function answers() { return bget('answers', {}); }
  function caseAns() { return bget('cases', {}); }
  function drills() { return bget('drills', {}); }
  function progressOf(sc) {
    var a = answers(), c = caseAns(), d = drills();
    var qs = qsOf(sc), cs = casesOf(sc), xs = exOf(sc);
    var done = 0, ok = 0, tried = 0;
    qs.forEach(function (q) { if (a[q.id]) { done++; tried++; if (a[q.id].ok) ok++; } });
    cs.forEach(function (x) { if (c[x.id]) { done++; tried++; if (c[x.id].ok) ok++; } });
    xs.forEach(function (x) { if (d[x.id]) { done++; } });
    return { done: done, total: qs.length + cs.length + xs.length, ok: ok, tried: tried };
  }
  function bar(v, label) { return '<div class="bar" role="img" aria-label="' + esc(label) + '"><span style="width:' + v + '%"></span></div>'; }

  /* ———— التوجيه ———— */
  function parseHash() {
    var p = (location.hash || '#library').replace(/^#/, '').split('/');
    if (p[0] === 'about') return { page: 'about' };
    if (p[0] === 'b' && p[1]) {
      if (!p[2]) return { page: 'book', book: p[1] };
      if (p[2] === 'bank') { history.replaceState(null, '', '#b/' + p[1] + '/all/bank'); return { page: 'act', book: p[1], scope: 'all', tab: 'bank' }; }
      return { page: 'act', book: p[1], scope: p[2], tab: p[3] || 'card' };
    }
    return { page: 'library' };
  }
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  function actHash(sc, tab) { return '#b/' + B.id + '/' + sc + '/' + tab; }

  function render() {
    route = parseHash();
    if (route.book && (!B || B.id !== route.book)) {
      main.innerHTML = '<p class="muted">جارٍ تحميل الكتاب…</p>';
      loadBook(route.book, function (b) {
        if (!b) { main.innerHTML = '<div class="panel"><h2>تعذّر فتح الكتاب</h2><p>لم يُعثر على بيانات هذا الكتاب.</p><button data-act="go" data-h="#library">عودة إلى الكتب</button></div>'; side.innerHTML = ''; return; }
        useBook(b); render();
      });
      return;
    }
    if (route.page === 'act') {
      if (route.scope !== 'all' && !TH[route.scope]) { go('#b/' + B.id); return; }
      if (!tabOk(route.scope, route.tab)) { route.tab = 'card'; history.replaceState(null, '', actHash(route.scope, 'card')); }
      bset('last', { scope: route.scope, tab: route.tab });
      if (route.tab === 'bank') BST.snap = null;
    }
    document.body.classList.toggle('in-book', !!route.book);
    document.body.classList.toggle('with-side', route.page === 'act');
    var html = '';
    if (route.page === 'library') html = libraryPage();
    else if (route.page === 'about') html = aboutPage();
    else if (route.page === 'book') html = bookPage();
    else html = actPage();
    var prev = actsSnap();
    main.innerHTML = html;
    clearTimeout(ACTS.timer); ACTS.open = false;
    side.innerHTML = route.page === 'act' ? sidePanel(prev) : '';
    updateNav();
    afterRender();
    window.scrollTo(0, 0);
    if (route.page === 'act') settleActs(prev);
    document.title = titleFor();
  }
  function titleFor() {
    if (route.page === 'act') return tabLabel(route.tab) + ' — ' + (route.scope === 'all' ? 'كل النظريات' : TH[route.scope].title) + ' — مسار النظريات';
    if (route.page === 'book') return B.title + ' — مسار النظريات';
    if (route.page === 'about') return 'عن الموقع — مسار النظريات';
    return 'مسار النظريات';
  }
  function updateNav() {
    var cur = route.page === 'library' ? 'library' : route.page === 'about' ? 'about' : '';
    document.querySelectorAll('[data-nav]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-nav') === cur); });
  }
  var afterFns = [];
  function after(fn) { afterFns.push(fn); }
  function afterRender() { var f = afterFns; afterFns = []; f.forEach(function (fn) { fn(); }); }

  /* ———— المكتبة ———— */
  function libraryPage() {
    var shelves = {}, order = [];
    MT.library.forEach(function (b) { if (!shelves[b.shelf]) { shelves[b.shelf] = []; order.push(b.shelf); } shelves[b.shelf].push(b); });
    var last = store.get('lastBook', null);
    var out = '<section class="hero lib-hero"><svg class="hero-branch" aria-hidden="true"><use href="#i-branch"/></svg>' +
      '<p class="eyebrow">مسار النظريات</p><h1>النظريات وأعلامها، كتابًا كتابًا</h1>' +
      '<p>كل كتاب هنا مجموعة نظريات من مذكرة مقرر أو فصل من كتابه، ولكل نظرية أنشطتها: بطاقتها، وخريطة مفاهيمها، ومراحلها، وأعلامها، ومواقفها التطبيقية، وتدريبها.</p></section>';
    order.forEach(function (s) {
      out += '<h2 class="shelf-title">' + h(s) + '</h2><div class="books">';
      shelves[s].forEach(function (b) {
        var cont = last === b.id ? '<span class="book-badge">آخر ما فتحت</span>' : '';
        out += '<article class="bookcard"><div class="bookcard-body">' + cont +
          '<h3>' + h(b.title) + '</h3><p class="small">' + h(b.source) + '، ' + h(b.pages) + '</p>' +
          '<p class="book-facts">' + countWord(b.theories.length, 'نظرية واحدة', 'نظريتان', 'نظريات', 'نظرية') + '، الحالة: ' + h(b.status) + '</p>' +
          '<div class="actions"><button class="primary" data-act="go" data-h="#b/' + b.id + '">افتح الكتاب</button></div></div></article>';
      });
      out += '</div>';
    });
    return out;
  }

  /* ———— صفحة الكتاب ———— */
  function bookPage() {
    store.set('lastBook', B.id);
    var last = bget('last', null);
    var nQ = B.questions.length, nT = B.theories.length;
    var resume = last && (last.scope === 'all' || TH[last.scope]) ? '<button class="primary" data-act="go" data-h="' + actHash(last.scope, last.tab) + '">تابع من حيث توقفت</button>' : '<button class="primary" data-act="go" data-h="' + actHash(B.theories[0].id, 'card') + '">ابدأ بالنظرية الأولى</button>';
    var out = '<section class="hero"><p class="eyebrow">' + h(B.source.course) + '، ' + h(B.source.chapter) + '</p><h1>' + h(B.title) + '</h1>' +
      '<p>' + h(B.intro) + '</p>' +
      '<div class="actions">' + resume + '<button data-act="go" data-h="' + actHash('all', 'card') + '">كل النظريات معًا</button></div>' +
      '<div class="stats"><span><strong>' + h(nT) + '</strong>نظرية</span><span><strong>' + h(nQ) + '</strong>سؤالًا</span><span><strong>' + h(B.exercises.length) + '</strong>تمرينًا</span><span><strong>' + h(B.cases.length) + '</strong>موقفًا</span><span>' + h(B.source.pagesLabel) + '</span></div></section>';
    out += prefaceBox();
    out += '<div class="sectionhead"><h2>النظريات</h2><span class="small">اختر نظرية لتفتح أنشطتها</span></div><ol class="theory-list">';
    B.theories.forEach(function (t) {
      var p = progressOf(t.id);
      var founders = (t.card && t.card.founders || []).map(function (f) { return f.name; }).join('، ');
      out += '<li><button class="theory-row' + hue(t) + '" data-act="go" data-h="' + actHash(t.id, 'card') + '">' +
        '<span class="t-num">' + h(t.n) + '</span>' +
        '<span class="t-main"><strong>' + h(t.title) + '</strong><span class="small">' + h(founders) + (founders ? '، ' : '') + h(range(t.from, t.to)) + '</span></span>' +
        '<span class="t-prog">' + bar(pct(p.done, p.total), 'أنجزت ' + p.done + ' من ' + p.total) + '<span class="small">' + h(p.done) + ' من ' + h(p.total) + '</span></span>' +
        '</button></li>';
    });
    out += '</ol>';
    out += '<p class="small foot-note">الحالة: ' + h(B.status) + '. المحتوى من نص ' + h(SW()) + ' وحده، ولكل عنصر زر يفتح صفحته في الأصل.</p>';
    return out;
  }
  // المدخل (B.preface): لوحة مطوية فوق قائمة النظريات، بأقسامها ونص المصدر وأزرار صفحاته
  function prefaceBox() {
    var P = B.preface;
    if (!P || !P.sections || !P.sections.length) return '';
    // نطاق الصفحات في الرأس: تُدمج نطاقات الأقسام المتصلة («ص ١٥٥–١٥٧ و١٨٤–١٨٦»)
    var runs = [];
    P.sections.map(function (s) { return [s.from, s.to]; }).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (r) {
      var last = runs[runs.length - 1];
      if (last && r[0] <= last[1] + 1) last[1] = Math.max(last[1], r[1]); else runs.push(r.slice());
    });
    var pages = runs.map(function (r, i) { var s = r[0] === r[1] ? ar(r[0]) : ar(r[0]) + '⁠–⁠' + ar(r[1]); return (i ? 'و' : 'ص ') + s; }).join(' ');
    var secs = P.sections.map(function (s) {
      return '<section class="pre-sec"><div class="map-head"><h3>' + h(s.title) + '</h3><span class="small">' + h(range(s.from, s.to)) + '</span></div><ul class="pre-items">' +
        s.items.map(function (x) {
          return '<li>' + (x.label ? '<strong class="pre-l">' + ltrParen(h(x.label)) + '</strong>' : '') + '<p class="q-text">' + ltrParen(h(x.text)) + ' ' + (x.pages ? srcs(x.pages) : src(x.page)) + '</p></li>';
        }).join('') + '</ul></section>';
    }).join('');
    return '<details class="panel preface"' + fold('pre:' + B.id) + '><summary><span class="pre-t">' + h(P.title) + '</span><span class="small fold-pg">' + h(pages) + '</span></summary>' +
      '<div class="pre-body">' + secs + '</div></details>';
  }

  /* ———— الشريط الجانبي ———— */
  // قائمة الأنشطة: على الشاشات الضيقة تنطوي خلف زر «الأنشطة»، وتنغلق بعد اختيار نشاط؛ ويتحرك اللون الكحلي إلى النشاط المفتوح
  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var ACTS = { open: false, timer: 0 };
  function actsSnap() {
    var nav = side.querySelector('.acts');
    if (!nav) return null;
    var a = nav.querySelector('.act-item.active');
    return { tab: a ? a.getAttribute('data-tab') : '', open: ACTS.open };
  }
  function setActs(open, focusToggle) {
    clearTimeout(ACTS.timer);
    ACTS.open = open;
    var nav = side.querySelector('.acts');
    if (!nav) return;
    nav.classList.toggle('open', open);
    var t = nav.querySelector('.acts-toggle');
    t.setAttribute('aria-expanded', String(open));
    if (focusToggle) t.focus();
  }
  // بعد رسم الشريط: يبقى اللون على النشاط السابق لحظة، ثم ينتقل إلى الحالي، ثم تنغلق القائمة إن كانت مفتوحة
  function settleActs(prev) {
    var nav = side.querySelector('.acts');
    if (!nav) return;
    var cur = nav.querySelector('[data-tab="' + route.tab + '"]'), shown = nav.querySelector('.act-item.active');
    var wasOpen = prev && prev.open;
    ACTS.open = !!wasOpen;
    if (shown === cur && !wasOpen) return;
    void nav.offsetWidth;
    requestAnimationFrame(function () {
      if (shown && shown !== cur) shown.classList.remove('active');
      if (cur) cur.classList.add('active');
      if (wasOpen) { clearTimeout(ACTS.timer); ACTS.timer = setTimeout(function () { setActs(false); }, REDUCED ? 0 : 300); }
    });
  }
  function sidePanel(prev) {
    var sc = route.scope, t = TH[sc];
    // ترتيب النظرية («أولًا»…) يظهر حيث يرقّم المصدر النظريات، وإلا فلا خانة له
    var head = '<div class="ctx' + (t && !t.ordinal ? ' no-ord' : '') + '"><button class="back-link" data-act="go" data-h="#b/' + B.id + '">' + h(B.title) + '</button>' +
      (t ? '<span class="ctx-num' + hue(t) + '">' + h(t.n) + '</span>' + (t.ordinal ? '<span class="ctx-name">' + h(t.ordinal) + '</span>' : '') + '<strong>' + h(t.title) + '</strong>'
         : '<span class="ctx-num all">ك</span><span class="ctx-name">النطاق</span><strong>كل النظريات</strong>') + '</div>';
    // prev: حال القائمة قبل الانتقال (النشاط الذي كان مفتوحًا، وهل كانت القائمة مفتوحة) ليتحرك اللون منه إلى الجديد ثم تنغلق
    var open = prev ? prev.open : ACTS.open;
    var shown = prev && prev.tab && prev.tab !== route.tab && tabOk(sc, prev.tab) && !REDUCED ? prev.tab : route.tab;
    var nav = '<nav class="acts' + (open ? ' open' : '') + '" aria-label="الأنشطة">' +
      '<button type="button" class="acts-toggle" data-act="actstoggle" aria-expanded="' + open + '" aria-controls="actsList">' +
      '<span class="acts-cur"><span class="nav-glyph" aria-hidden="true">' + ticon(route.tab) + '</span><span>' + h(tabLabel(route.tab)) + '</span></span>' +
      '<span class="acts-more">الأنشطة<svg class="chev" aria-hidden="true"><use href="#i-down"/></svg></span></button>' +
      '<div class="acts-list" id="actsList"><div class="acts-clip"><div class="acts-inner">';
    GROUPS.forEach(function (g) {
      var items = TABS.filter(function (x) { return x.group === g.id && (!x.when || x.when(sc)); });
      if (!items.length) return;
      nav += '<div class="acts-group" role="group" aria-labelledby="ag-' + g.id + '"><p class="nav-group" id="ag-' + g.id + '">' + h(g.label) + '</p>';
      items.forEach(function (x) {
        nav += '<button class="act-item' + (x.id === shown ? ' active' : '') + '" data-act="go" data-tab="' + x.id + '" data-h="' + actHash(sc, x.id) + '"' + (x.id === route.tab ? ' aria-current="page"' : '') + '>' +
          '<span class="nav-glyph" aria-hidden="true">' + ticon(x.id) + '</span><span class="act-l">' + h(x.label) + '</span></button>';
      });
      nav += '</div>';
    });
    nav += '</div></div></div></nav>';
    var p = progressOf(sc);
    var prog = '<div class="progressbox"><strong class="small">تقدّمك في ' + (t ? 'هذه النظرية' : 'الكتاب') + '</strong>' + bar(pct(p.done, p.total), '') +
      '<p>' + h(p.done) + ' من ' + h(p.total) + ' عنصرًا تدريبيًا' + (p.tried ? '، والدقة ' + h(pct(p.ok, p.tried)) + '٪' : '') + '</p></div>';
    return head + nav + prog;
  }
  function theoryItems(allV, withTab) {
    return [{ v: allV, label: 'كل النظريات', all: true }].concat(B.theories.map(function (t) {
      var ok = !withTab || tabOk(t.id, route.tab);
      return { v: t.id, label: t.title, n: t.n, hue: hue(t), disabled: !ok, note: ok ? '' : '(لا يوجد فيها هذا النشاط)' };
    }));
  }
  function scopeBar() {
    return '<div class="scopebar"><span class="scope-l" aria-hidden="true">النظرية</span>' + dd({ chg: 'scope', label: 'النظرية', value: route.scope, items: theoryItems('all', true) }) + '</div>';
  }
  function alsoIn(t) {
    var other = MT.library.filter(function (b) { return b.id !== B.id && b.theories.some(function (x) { return x.key === t.key; }); });
    if (!other.length) return '';
    return '<p class="also">ترد هذه النظرية أيضًا في: ' + other.map(function (b) { var x = b.theories.filter(function (y) { return y.key === t.key; })[0]; return '<button class="row-link" data-act="go" data-h="#b/' + b.id + '/' + x.id + '/card">' + h(b.title) + '</button>'; }).join('، ') + '</p>';
  }

  /* ———— صفحة النشاط ———— */
  function actPage() {
    var sc = route.scope, t = TH[sc];
    var head = '<p class="eyebrow">' + h(tabLabel(route.tab)) + '</p><h1>' + h(t ? t.title : 'كل النظريات') + '</h1>' + (t ? alsoIn(t) : '') + scopeBar();
    var body = ({ card: cardTab, map: mapTab, stages: stagesTab, figures: figuresTab, table: tableTab, bank: bankTab, cases: casesTab, practice: practiceTab, which: whichTab })[route.tab](sc);
    return head + body;
  }

  /* —— ١. بطاقة النظرية —— */
  function selfState() { return bget('self', {}); }
  function selfBlock(key, inner) {
    var test = bget('selftest', false);
    if (!test) return inner;
    var st = selfState()[key];
    var open = OPENED[key];
    if (!open) return '<div class="reveal"><button data-act="reveal" data-k="' + esc(key) + '">اكشف</button></div>';
    var rate = ['known', 'partial', 'unknown'].map(function (r, i) { var lbl = ['أعرفه', 'جزئيًا', 'لم أعرفه'][i]; return '<button class="rate' + (st === r ? ' on' : '') + '" data-act="rate" data-k="' + esc(key) + '" data-r="' + r + '">' + lbl + '</button>'; }).join('');
    return inner + '<div class="rates" role="group" aria-label="قيّم معرفتك">' + rate + '</div>';
  }
  var OPENED = {};
  var FOLD = {};
  function fold(key) { return ' data-fold="' + key + '"' + (FOLD[key] ? ' open' : ''); }
  function quote(o) { return o ? '<p class="q-text">' + h(o.text) + ' ' + (o.pages ? srcs(o.pages) : src(o.page)) + '</p>' : ''; }
  // لكل نظرية لون (th-1 … th-11) يميزها أينما ظهرت: رقمها وحدّها ورأسها؛ أما أقسام البطاقة فبألوان الموقع
  function hue(t) { return ' th-' + t.n; }
  // رمز لكل قسم من أقسام البطاقة
  var SECIC = {
    def: '<path d="M3 5.5c2.5-1 6-1 9 .5 3-1.5 6.5-1.5 9-.5V19c-2.5-1-6-1-9 .5-3-1.5-6.5-1.5-9-.5z M12 6v13.5"/>',
    who: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6"/>',
    key: '<circle cx="8" cy="15.5" r="3.8"/><path d="m10.8 12.7 8.2-8.2 M16 7.5l2.2 2.2 M13.6 9.9l2 2"/>',
    stages: TICON.stages,
    apps: '<path d="M2.5 9.5 12 5l9.5 4.5L12 14z M6.5 11.6v4c1.5 1.5 3.5 2.2 5.5 2.2s4-.7 5.5-2.2v-4 M21.5 9.5v5"/>'
  };
  function secH(ic, title) { return '<h3 class="sec-h"><span class="sec-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + SECIC[ic] + '</svg></span>' + h(title) + '</h3>'; }
  function cardOf(t) {
    var c = t.card || {};
    var out = '';
    if (c.definition || c.focus) {
      out += '<section class="card-sec">' + secH('def', 'التعريف') + '<div class="def-box">' + selfBlock(t.id + ':def', quote(c.definition) + (c.focus ? '<div class="def-focus"><p class="label">ما تركز عليه</p>' + quote(c.focus) + '</div>' : '')) + '</div></section>';
    }
    if (c.founders && c.founders.length) {
      out += '<section class="card-sec">' + secH('who', foundersLabel(c.founders)) + '<ul class="founders">' + c.founders.map(function (f) {
        var fig = (t.figures || []).filter(function (x) { return x.name === f.name; })[0];
        return '<li class="founder"><strong class="f-name">' + h(f.name) + '</strong>' + (f.latin ? '<span class="latin" dir="ltr">' + esc(f.latin) + '</span>' : '') + (fig && fig.dates ? '<span class="f-dates">' + h(fig.dates) + '</span>' : '') + (f.role ? '<span class="small f-role">' + h(f.role) + '</span>' : '') + '<span class="f-src">' + src(f.page) + '</span></li>';
      }).join('') + '</ul></section>';
    }
    if (c.concepts && c.concepts.length) {
      out += '<section class="card-sec">' + secH('key', 'المفاهيم الأساسية') + '<dl class="concepts">' + c.concepts.map(function (x, i) {
        return '<div class="concept"><dt>' + ltrParen(h(x.term)) + '</dt><dd>' + selfBlock(t.id + ':c' + i, '<p class="q-text">' + h(x.text) + ' ' + src(x.page) + '</p>') + '</dd></div>';
      }).join('') + '</dl></section>';
    }
    if (t.stages && t.stages.items && t.stages.items.length) {
      out += '<section class="card-sec">' + secH('stages', t.stages.title) + '<ol class="stage-names">' + t.stages.items.map(function (s) { return '<li>' + h(s.name) + (s.age ? ' <span class="small">(' + h(s.age) + ')</span>' : '') + '</li>'; }).join('') +
        '</ol><button class="row-link" data-act="go" data-h="' + actHash(t.id, 'stages') + '">افتح سلّم المراحل</button></section>';
    }
    if (c.applications && c.applications.length) {
      out += '<section class="card-sec">' + secH('apps', B.appsTitle || 'التطبيقات التربوية') + '<ol class="apps">' + c.applications.map(function (x, i) {
        return '<li class="app"><span class="app-n" aria-hidden="true">' + h(i + 1) + '</span><div class="app-b"><strong>' + h(x.title) + '</strong>' + selfBlock(t.id + ':a' + i, '<p class="q-text">' + h(x.text) + ' ' + src(x.page) + '</p>') + '</div></li>';
      }).join('') + '</ol></section>';
    }
    return out || '<p class="muted">لم تُجهَّز بطاقة هذه النظرية بعد.</p>';
  }
  // «الرائد» أو «الرائدان» أو «الرواد»: المدخل المزدوج (اسمه اللاتيني فيه «&»، مثل «Mayer & Salovey») يُعدّ اثنين
  function foundersLabel(fs) {
    fs = fs || [];
    if (fs.length > 1) return 'الرواد';
    return fs.length && /&/.test(fs[0].latin || '') ? 'الرائدان' : 'الرائد';
  }
  function selfCount(sc) {
    var s = selfState(), n = 0, k = 0;
    Object.keys(s).forEach(function (key) { var tid = key.split(':')[0]; if (inScope(sc, tid)) { n++; if (s[key] === 'known') k++; } });
    return { n: n, k: k };
  }
  // زر «افتح الكل / اطوِ الكل» لطيّات النظريات في نطاق «كل النظريات»
  function foldAllBtn(p) {
    var all = B.theories.every(function (t) { return FOLD[p + ':' + t.id]; });
    return '<button class="foldall" data-act="foldall" data-p="' + p + '" aria-expanded="' + all + '"><svg class="tic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 9 5 5 5-5 M7 4.5l5 5 5-5"/></svg><span class="fa-l">' + (all ? 'اطوِ الكل' : 'افتح الكل') + '</span></button>';
  }
  function syncFoldAll() {
    var b = main.querySelector('[data-act="foldall"]');
    if (!b) return;
    var ds = main.querySelectorAll('details[data-fold^="' + b.getAttribute('data-p') + ':"]');
    var all = ds.length > 0 && [].every.call(ds, function (d) { return d.open; });
    b.setAttribute('aria-expanded', String(all));
    b.querySelector('.fa-l').textContent = all ? 'اطوِ الكل' : 'افتح الكل';
  }
  function theoryHead(t, withRange) {
    return '<summary><span class="t-num sm">' + h(t.n) + '</span><span class="fold-t">' + h(t.title) + '</span>' + (withRange ? '<span class="small fold-pg">' + h(range(t.from, t.to)) + '</span>' : '') + '</summary>';
  }
  function cardTab(sc) {
    var test = bget('selftest', false);
    var sc2 = selfCount(sc);
    var tools = '<div class="toolbar"><label class="switch"><input type="checkbox" data-chg="selftest"' + (test ? ' checked' : '') + '> <span>اختبر نفسك: أخفِ الشروح، وتذكّرها، ثم اكشفها وقيّم نفسك</span></label>' +
      (sc2.n ? '<span class="small">قيّمت ' + h(sc2.n) + '، منها ' + h(sc2.k) + ' «أعرفه»</span>' : '') + (sc === 'all' ? foldAllBtn('card') : '') + '</div>';
    if (sc !== 'all') return draftNote('card') + tools + '<div class="panel studycard' + hue(TH[sc]) + '">' + cardOf(TH[sc]) + '</div>';
    return draftNote('card') + tools + B.theories.map(function (t) {
      return '<details class="panel theory-fold' + hue(t) + '"' + fold('card:' + t.id) + '>' + theoryHead(t, true) + '<div class="fold-body">' + cardOf(t) + '</div></details>';
    }).join('');
  }

  /* —— ٢. خريطة المفاهيم —— */
  var MAPSEL = {};
  function mapOf(t) {
    var out = '';
    (t.topics || []).forEach(function (tp, ti) {
      var key = t.id + ':' + ti, sel = MAPSEL[key];
      out += '<section class="panel map-topic"><div class="map-head"><h3>' + h(tp.title) + '</h3><span class="small">' + h(range(tp.from, tp.to)) + '</span></div>' +
        (tp.intro ? '<p class="map-intro">' + h(tp.intro) + '</p>' : '') + '<div class="nodes">' +
        tp.nodes.map(function (n, ni) { return '<button class="node' + (sel === ni ? ' on' : '') + '" data-act="node" data-k="' + key + '" data-i="' + ni + '" aria-expanded="' + (sel === ni) + '">' + h(n[0]) + '</button>'; }).join('') + '</div>';
      if (sel != null && tp.nodes[sel]) { var n = tp.nodes[sel]; out += '<div class="node-detail"><strong>' + h(n[0]) + '</strong><p>' + h(n[1]) + '</p><div class="srcs">' + srcs(n.slice(2)) + '</div></div>'; }
      out += (t.images || []).filter(function (im) { return im.topic === ti; }).map(figImg).join('');
      out += '</section>';
    });
    // شكل لا موضوع له في الخريطة يظهر بعد موضوعاتها
    var nt = (t.topics || []).length, loose = (t.images || []).filter(function (im) { return !(im.topic >= 0 && im.topic < nt); });
    if (loose.length) out += '<section class="panel map-topic">' + loose.map(figImg).join('') + '</section>';
    (t.comparisons || []).forEach(function (c) {
      out += '<details class="panel table-fold"' + fold('tbl:' + c.id) + '><summary>جدول: ' + h(c.title) + ' <span class="small">' + h(c.ref || '') + '</span></summary>' + (c.desc ? '<p class="small">' + h(c.desc) + '</p>' : '') +
        '<div class="scroll"><table><thead><tr>' + c.headings.map(function (x) { return '<th>' + h(x) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        c.rows.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + h(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
        (c.note ? '<p class="small">' + h(c.note) + '</p>' : '') + '<div class="srcs">' + src(c.page) + '</div></details>';
    });
    return out;
  }
  // شكل من أشكال المصدر (t.images): الصورة المقتطعة، وتحتها عنوانها كما طُبع نصًا، وزر صفحته، وملاحظة الموقع عليه
  function figImg(im) {
    return '<figure class="map-fig"><div class="map-fig-img"><img src="books/' + esc(B.id) + '/' + esc(im.file) + '" alt="' + esc(ar(String(im.caption || '').replace(/[«»]/g, ''))) + '" loading="lazy"></div>' +
      '<figcaption><span class="fig-cap">' + h(im.caption) + '</span> ' + src(im.page) + (im.note ? '<span class="small fig-note">' + h(im.note) + '</span>' : '') + '</figcaption></figure>';
  }
  function mapTab(sc) {
    var intro = '<p class="small lead">اضغط أي مفهوم لترى شرحه من ' + h(SW()) + ' وصفحته.</p>';
    if (sc !== 'all') return intro + '<div class="th-block' + hue(TH[sc]) + '">' + mapOf(TH[sc]) + '</div>';
    return '<div class="toolbar">' + intro + foldAllBtn('map') + '</div>' + B.theories.map(function (t) { return '<details class="theory-fold plain' + hue(t) + '"' + fold('map:' + t.id) + '>' + theoryHead(t, false) + '<div class="fold-body">' + mapOf(t) + '</div></details>'; }).join('');
  }

  /* —— ٣. سلّم المراحل —— */
  var STMODE = {};
  function stageDrills(t) {
    var s = t.stages, it = s.items, d = [];
    d.push({ id: 'st-' + t.id + '-order', type: 'order', theory: t.id, page: s.page, title: 'رتّب: ' + s.title, prompt: s.kind === 'hierarchy' ? 'رتّب المستويات من القاعدة إلى القمة.' : 'رتّب العناصر كما وردت في ' + SW() + '.', items: it.map(function (x) { return x.name; }) });
    var withAge = it.filter(function (x) { return x.age; });
    if (withAge.length >= 3) d.push({ id: 'st-' + t.id + '-age', type: 'match', theory: t.id, page: s.page, title: 'وصّل كل مرحلة بعمرها', prompt: 'اختر لكل مرحلة المدى العمري الذي ' + swV('حددته', 'حدده') + ' ' + SW() + '.', left: 'المرحلة', right: 'العمر', pairs: withAge.map(function (x) { return [x.name, x.age]; }) });
    var withV = it.filter(function (x) { return x.virtue; });
    if (withV.length >= 3) d.push({ id: 'st-' + t.id + '-virtue', type: 'match', theory: t.id, page: s.page, title: 'وصّل كل أزمة بفضيلتها', prompt: 'اختر لكل أزمة الفضيلة التي ' + swV('نصت', 'نص') + ' عليها ' + SW() + '.', left: 'الأزمة', right: 'الفضيلة', pairs: withV.map(function (x) { return [x.name, x.virtue]; }) });
    if (s.groups && s.groups.length) d.push({ id: 'st-' + t.id + '-group', type: 'match', theory: t.id, page: s.page, title: 'وصّل كل مرحلة بمستواها', prompt: 'اختر لكل مرحلة المستوى الذي تندرج تحته.', left: 'المرحلة', right: 'المستوى', pairs: it.map(function (x) { return [x.name, s.groups[x.group].name]; }) });
    return d;
  }
  function ladderOf(t) {
    var s = t.stages, it = s.items.map(function (x, i) { return { x: x, i: i }; });
    var cls = 'ladder k-' + s.kind;
    var rows = '', lastG = null;
    var list = s.kind === 'hierarchy' ? it.slice().reverse() : it;
    list.forEach(function (o, k) {
      var x = o.x;
      if (s.groups && s.groups.length && x.group !== lastG) { lastG = x.group; var g = s.groups[x.group]; rows += '<li class="lad-group"><strong>' + h(g.name) + '</strong>' + (g.text ? '<span class="small"> ' + h(g.text) + '</span>' : '') + ' ' + src(g.page) + '</li>'; }
      var w = s.kind === 'hierarchy' ? ' style="--w:' + Math.round(58 + k * (42 / Math.max(1, it.length - 1))) + '%"' : '';
      rows += '<li class="lad-step"' + w + '><span class="lad-n">' + h(o.i + 1) + '</span><div class="lad-body"><strong>' + h(x.name) + '</strong>' +
        (x.age ? '<span class="chip">' + h(x.age) + '</span>' : '') + (x.virtue ? '<span class="chip gold">فضيلة ' + h(x.virtue) + '</span>' : '') +
        '<p>' + h(x.text) + ' ' + (x.pages ? srcs(x.pages) : src(x.page)) + '</p></div></li>';
    });
    return '<ol class="' + cls + '">' + rows + '</ol>' + (s.note ? '<p class="note">' + h(s.note) + '</p>' : '');
  }
  function stagesOne(t) {
    var mode = STMODE[t.id] || 'view';
    var ds = stageDrills(t);
    var seg = '<div class="seg" role="tablist"><button role="tab" class="' + (mode === 'view' ? 'on' : '') + '" data-act="stmode" data-t="' + t.id + '" data-m="view">اعرض</button>' +
      ds.map(function (d, i) { return '<button role="tab" class="' + (mode === String(i) ? 'on' : '') + '" data-act="stmode" data-t="' + t.id + '" data-m="' + i + '">' + h(d.title.replace(/^رتّب: .*/, 'رتّب')) + '</button>'; }).join('') + '</div>';
    var body = mode === 'view' ? ladderOf(t) : drillView(ds[+mode], true);
    return '<section class="panel stage-panel"><div class="map-head"><h3>' + h(t.stages.title) + '</h3>' + src(t.stages.page) + '</div>' + seg + body + '</section>';
  }
  function stagesTab(sc) {
    var ts = scopeTheories(sc).filter(function (t) { return t.stages && t.stages.items && t.stages.items.length; });
    return draftNote('stages') + ts.map(function (t) { return '<div class="th-block' + hue(t) + '">' + (sc === 'all' ? '<h2 class="fold-title"><span class="t-num sm">' + h(t.n) + '</span> ' + h(t.title) + '</h2>' : '') + stagesOne(t) + '</div>'; }).join('');
  }

  /* —— الجدول الجامع: النظريات كلها في جدول واحد للمراجعة (في نطاق «كل النظريات» وحده) —— */
  function tableTab() {
    var dash = '<span class="sum-dash">—</span>';
    var rows = B.theories.map(function (t) {
      var c = t.card || {}, st = t.stages;
      var founders = (c.founders || []).map(function (f) {
        return '<span class="sum-f"><strong>' + h(f.name) + '</strong>' + (f.latin ? '<span class="latin" dir="ltr">' + esc(f.latin) + '</span>' : '') + src(f.page) + '</span>';
      }).join('');
      var focus = c.focus ? '<p class="q-text">' + h(c.focus.text) + ' ' + src(c.focus.page) + '</p>' : dash;
      var cs = c.concepts || [];
      var concepts = cs.length ? '<ul class="sum-list">' + cs.map(function (x) { return '<li>' + ltrParen(h(x.term)) + '</li>'; }).join('') + '</ul><div class="srcs">' + srcs(cs.map(function (x) { return x.page; })) + '</div>' : dash;
      var stages = st && st.items && st.items.length ? '<p class="small sum-cap">' + h(st.title) + '</p><ol class="sum-list">' + st.items.map(function (x) { return '<li>' + h(x.name) + '</li>'; }).join('') + '</ol><div class="srcs">' + src(st.page) + '</div>' : dash;
      return '<tr class="' + hue(t).trim() + '"><th scope="row" data-label="النظرية"><button class="sum-t" data-act="go" data-h="' + actHash(t.id, 'card') + '" title="افتح بطاقتها"><span class="t-num sm">' + h(t.n) + '</span><span class="sum-tt">' + h(t.title) + '<span class="small">' + h(range(t.from, t.to)) + '</span></span></button></th>' +
        '<td data-label="' + foundersLabel(c.founders) + '">' + (founders || dash) + '</td>' +
        '<td data-label="ما تركز عليه">' + focus + '</td>' +
        '<td data-label="المفاهيم الأساسية">' + concepts + '</td>' +
        '<td data-label="المراحل أو المستويات">' + stages + '</td></tr>';
    }).join('');
    return '<p class="small lead">' + allTheoriesWord(B.theories.length) + ' في جدول واحد للمراجعة. اضغط اسم النظرية لتفتح بطاقتها، أو رقم الصفحة لتراجع الأصل. والشرطة (—) تعني أن بطاقة النظرية ليس فيها نص مستقل لهذا العنصر.</p>' +
      '<div class="sum-wrap"><table class="sum-table"><thead><tr><th scope="col">النظرية</th><th scope="col">الرواد</th><th scope="col">ما تركز عليه</th><th scope="col">المفاهيم الأساسية</th><th scope="col">المراحل أو المستويات</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  /* —— ٤. الأعلام و«من أنا؟» —— */
  var WHO = null;
  // البدائل الخاطئة من أعلام الكتاب كلهم، ومنهم من لا قرائن له (بقرار المالك: يخفف كشف صيغة الجمع في المدخل المزدوج)
  function allFigs() { var a = [], seen = {}; B.theories.forEach(function (t) { (t.figures || []).forEach(function (f) { if (!seen[f.name]) { seen[f.name] = 1; a.push({ f: f, t: t }); } }); }); return a; }
  function newWho(sc) {
    var pool = figsOf(sc).filter(function (o) { return o.f.clues && o.f.clues.length; });
    if (!pool.length) return null;
    var prev = WHO && WHO.name;
    var cand = pool.length > 1 ? pool.filter(function (o) { return o.f.name !== prev; }) : pool;
    var target = cand[Math.floor(Math.random() * cand.length)];
    var others = shuffle(allFigs().filter(function (o) { return o.f.name !== target.f.name; })).slice(0, 3);
    return { sc: sc, name: target.f.name, t: target.t.id, shown: 1, pick: null, options: shuffle([target].concat(others)).map(function (o) { return o.f.name; }) };
  }
  function whoView(sc) {
    if (!WHO || WHO.sc !== sc) WHO = newWho(sc);
    if (!WHO) return '';
    var fig = null; figsOf(sc).forEach(function (o) { if (o.f.name === WHO.name) fig = o.f; });
    if (!fig) { WHO = newWho(sc); return whoView(sc); }
    var done = WHO.pick != null, ok = WHO.pick === WHO.name;
    var clues = fig.clues.slice(0, done ? fig.clues.length : WHO.shown).map(function (c, i) { return '<li><span class="small">القرينة ' + h(i + 1) + '</span> ' + h(c.text) + '</li>'; }).join('');
    var opts = WHO.options.map(function (n) {
      var c = done ? (n === WHO.name ? ' right' : (n === WHO.pick ? ' wrong' : '')) : '';
      return '<button class="opt' + c + '" data-act="whopick" data-n="' + esc(n) + '"' + (done ? ' disabled' : '') + '>' + h(n) + '</button>';
    }).join('');
    var res = '';
    if (done) {
      var best = bget('who', {});
      res = '<p class="verdict ' + (ok ? 'ok' : 'no') + '">' + (ok ? 'أصبت، بعد ' + countWord(WHO.shown, 'قرينة واحدة', 'قرينتين', 'قرائن', 'قرينة') + '.' : 'الجواب: ' + h(WHO.name) + '.') + ' ' + src(fig.page) + '</p>';
    }
    return '<section class="panel who"><div class="map-head"><h3>من أنا؟</h3><span class="small">تظهر القرائن واحدة بعد أخرى؛ حاول أن تعرف العلم بأقل عدد منها.</span></div>' +
      '<ol class="clues">' + clues + '</ol>' +
      (!done && WHO.shown < fig.clues.length ? '<button data-act="whomore">قرينة أخرى</button>' : '') +
      '<div class="opts">' + opts + '</div>' + res +
      (done ? '<div class="actions"><button class="primary" data-act="whonext">علم آخر</button></div>' : '') + '</section>';
  }
  // ما بين قوسين بحروف لاتينية (مثل «(Strange Situation)») يُعزل اتجاهه ولا ينكسر بين سطرين
  // المصطلح اللاتيني بين قوسين يُعزل باتجاه يسار-يمين حتى لا تنقلب أقواسه إذا التفّ السطر،
  // ولا يُمنع التفافه إلا إذا كان كلمة واحدة (فالعبارة الطويلة كانت تتجاوز عمود الجدول الجامع)
  function ltrParen(html) {
    return html.replace(/\(([A-Za-z][^()<>؀-ٟ٪-ۿ]*)\)/g, function (m, s) {
      return '<bdi dir="ltr"' + (/\s/.test(s) ? '' : ' class="nw"') + '>(' + s + ')</bdi>';
    });
  }
  // صف في جدول الأعلام: العلم والتعريف به وتاريخه، ثم النظرية، ثم ما يميزه من حاشيته، ثم زر الصفحة
  function figRow(f, t) {
    var who = [f.origin, f.institution].filter(Boolean).join('، ') || f.field || '';
    return '<tr><td data-label="العلم"><strong>' + h(f.name) + '</strong>' +
      (f.latin ? '<span class="latin" dir="ltr">' + esc(f.latin) + '</span>' : '') +
      (f.dates ? '<span class="fig-dates">' + h(f.dates) + '</span>' : '') +
      (who ? '<span class="small fig-who">' + h(who) + '</span>' : '') + '</td>' +
      '<td data-label="النظرية"><span class="th-main' + hue(t) + '">' + h(t.title) + '</span>' + (f.idea ? '<span class="small">' + h(f.idea) + '</span>' : '') + '</td>' +
      '<td data-label="ما يميزه">' + ltrParen(h(f.contribution || f.explain || '')) + '</td>' +
      '<td data-label="الصفحة" class="fig-pg">' + src(f.page) + '</td></tr>';
  }
  var FMODE = {}, ASKRESET = false;
  function figuresTab(sc) {
    var list = figsOf(sc), canWho = list.some(function (o) { return o.f.clues && o.f.clues.length; });
    var mode = canWho && FMODE[sc] === 'who' ? 'who' : 'cards';
    var seg = canWho ? '<div class="seg" role="tablist"><button role="tab" class="' + (mode === 'cards' ? 'on' : '') + '" data-act="fmode" data-m="cards">جدول الأعلام</button><button role="tab" class="' + (mode === 'who' ? 'on' : '') + '" data-act="fmode" data-m="who">من أنا؟</button></div>' : '';
    var body = mode === 'who' ? whoView(sc)
      : '<p class="small lead">من ' + h(B.figsFrom || 'حواشي الفصل ومتنه') + '، ولكل علم زر برقم صفحته يفتح الأصل.' + (canWho ? ' وفي «من أنا؟» تتعرف العلم من قرائن تظهر تباعًا.' : '') + '</p>' +
        '<p class="small fig-count">' + countWord(list.length, 'علم واحد', 'علمان', 'أعلام', 'علمًا') + '</p>' +
        '<div class="fig-wrap"><table class="fig-table"><thead><tr><th scope="col">العلم</th><th scope="col">النظرية</th><th scope="col">ما يميزه</th><th scope="col">الصفحة</th></tr></thead><tbody>' +
        list.map(function (o) { return figRow(o.f, o.t); }).join('') + '</tbody></table></div>';
    return draftNote('figures') + seg + body;
  }

  /* —— محرك سؤال الاختيار (التدريب والمواقف والبنك) —— */
  var QS = {}; // حالة كل جلسة: {i, pick}
  function qState(key, n) { var s = QS[key]; if (!s || s.n !== n) s = QS[key] = { i: 0, pick: null, n: n }; return s; }
  function choiceCard(o) {
    // o: {key, kind, item, idx, total, stem, options, correct, saved, explain, extraHead}
    var picked = o.saved ? o.saved.c : null, done = picked != null;
    var opts = o.options.map(function (op, i) {
      var cls = '';
      var mark = '';
      if (done) { cls = i === o.correct ? ' right' : (i === picked ? ' wrong' : ' dim'); mark = i === o.correct ? '<span class="mark">✓ الإجابة الصحيحة</span>' : i === picked ? '<span class="mark">✗ اختيارك</span>' : ''; }
      else if (QS[o.key].pick === i) cls = ' sel';
      return '<button class="opt' + cls + '" data-act="pick" data-k="' + o.key + '" data-i="' + i + '"' + (done ? ' disabled' : '') + ' aria-pressed="' + (QS[o.key].pick === i) + '"><span class="letter">' + LETTERS[i] + '</span><span class="otext">' + h(op) + '</span>' + mark + '</button>';
    }).join('');
    var grid = '<div class="numgrid" aria-label="الانتقال إلى سؤال">' + o.list.map(function (x, i) {
      var s = o.savedAll[x.id], c = s ? (s.ok ? ' ok' : ' no') : '';
      return '<button class="num' + c + (i === o.idx ? ' cur' : '') + '" data-act="qjump" data-k="' + o.key + '" data-i="' + i + '" aria-label="السؤال ' + (i + 1) + '">' + ar(i + 1) + '</button>';
    }).join('') + '</div>';
    var foot = done ? '<div class="explain' + (o.saved.ok ? ' ok' : ' no') + '"><p class="verdict">' + (o.saved.ok ? 'إجابة صحيحة.' : 'إجابة غير صحيحة.') + '</p>' + o.explain + '</div>'
      : '<div class="actions"><button class="primary" data-act="check" data-k="' + o.key + '"' + (QS[o.key].pick == null ? ' disabled' : '') + '>تحقق</button></div>';
    var nav = '<div class="actions qnav"><button data-act="qstep" data-k="' + o.key + '" data-d="-1"' + (o.idx === 0 ? ' disabled' : '') + '>السابق</button><button data-act="qstep" data-k="' + o.key + '" data-d="1"' + (o.idx === o.total - 1 ? ' disabled' : '') + '>التالي</button>' +
      (done ? '<button class="row-link" data-act="retry" data-k="' + o.key + '">أعد هذا السؤال</button>' : '') + '</div>';
    return '<section class="panel qcard"><div class="qhead"><span class="counter">' + h(o.idx + 1) + ' من ' + h(o.total) + '</span>' + (o.extraHead || '') + '</div>' + (o.pre || '') +
      '<p class="qtext" tabindex="-1">' + h(o.stem) + '</p><div class="opts">' + opts + '</div>' + foot + nav + grid + '</section>';
  }

  /* —— ٥. المواقف التطبيقية —— */
  function casesTab(sc) {
    var list = casesOf(sc), key = 'cases:' + sc, st = qState(key, list.length);
    if (st.i >= list.length) st.i = 0;
    var x = list[st.i], all = caseAns();
    var th = TH[x.theory];
    var explain = '<p>' + h(x.why) + ' ' + src(x.page) + '</p>';
    var head = (sc === 'all' ? '<span class="chip">' + h(th.short || th.title) + '</span>' : '');
    var done = list.filter(function (y) { return all[y.id]; }).length, ok = list.filter(function (y) { return all[y.id] && all[y.id].ok; }).length;
    // بدائل المواقف: تطبيقات النظرية (الافتراض)، أو فئات تصنيفها حين يكون meta.casesFrom = "categories"
    var ask = B.casesFrom === 'categories' ? 'اختر الفئة التي يظهر فيها من تصنيف النظرية كما ورد في ' : 'اختر التطبيق التربوي الذي يظهر فيه من تطبيقات النظرية كما وردت في ';
    return draftNote('cases') + '<p class="small lead">اقرأ الموقف، ثم ' + ask + h(SW()) + '. أجبت عن ' + h(done) + ' من ' + h(list.length) + (done ? '، صحيحها ' + h(ok) : '') + '.</p>' +
      choiceCard({ key: key, list: list, savedAll: all, idx: st.i, total: list.length, stem: x.ask, options: x.options, correct: x.correct, saved: all[x.id], explain: explain, extraHead: head,
        pre: '<div class="situation"><span class="label">الموقف (صياغة تعليمية من الموقع)</span><p>' + h(x.situation) + '</p></div>' });
  }

  /* —— ٦. التدريب والتمارين —— */
  var PMODE = {};
  function practiceTab(sc) {
    var qs = qsOf(sc), os = exOf(sc, 'order'), ms = exOf(sc, 'match'), ks = exOf(sc, 'classify');
    var avail = { mcq: qs.length, order: os.length, match: ms.length, classify: ks.length };
    var mode = PMODE[sc] && avail[PMODE[sc]] ? PMODE[sc] : (qs.length ? 'mcq' : os.length ? 'order' : ms.length ? 'match' : 'classify');
    var a = answers(), d = drills();
    function doneOf(xs) { return xs.filter(function (x) { return d[x.id]; }).length; }
    var segs = [['mcq', 'اختيار من متعدد', qs.length, qs.filter(function (q) { return a[q.id]; }).length], ['order', 'ترتيب', os.length, doneOf(os)], ['match', 'توصيل', ms.length, doneOf(ms)], ['classify', 'تصنيف', ks.length, doneOf(ks)]]
      .filter(function (s) { return s[2]; });
    var seg = '<div class="seg" role="tablist">' + segs.map(function (s) { return '<button role="tab" class="' + (mode === s[0] ? 'on' : '') + '" data-act="pmode" data-m="' + s[0] + '">' + h(s[1]) + ' <span class="small">' + h(s[3]) + '/' + h(s[2]) + '</span></button>'; }).join('') + '</div>';
    var body = '';
    if (mode === 'mcq') {
      var key = 'q:' + sc, st = qState(key, qs.length); if (st.i >= qs.length) st.i = 0;
      var q = qs[st.i], th = TH[q.theory];
      var cat = B.categories && B.categories[q.cat] ? '<span class="chip">' + h(B.categories[q.cat]) + '</span>' : '';
      var sv = a[q.id], wrong = sv && !sv.ok;
      var expl = (wrong ? '<p><strong>الإجابة الصحيحة (' + LETTERS[q.correct] + '):</strong> ' + h(q.options[q.correct]) + '</p>' : '') + '<p><strong>التعليل:</strong> ' + h(q.why) + '</p>' + (wrong ? whyNotRow(q, sv.c) : '') + '<div class="srcs">' + src(q.page) + '</div>';
      body = choiceCard({ key: key, list: qs, savedAll: a, idx: st.i, total: qs.length, stem: q.q, options: q.options, correct: q.correct, saved: a[q.id], explain: expl, extraHead: (sc === 'all' ? '<span class="chip">' + h(th.short || th.title) + '</span>' : '') + cat });
    } else {
      body = ({ order: os, match: ms, classify: ks })[mode].map(function (x) { return drillView(x, false); }).join('');
    }
    return seg + body;
  }

  /* —— محرك تمارين الترتيب والتوصيل والتصنيف —— */
  var DR = {};
  function drState(x, fresh) {
    var s = DR[x.id];
    if (!s || fresh) {
      var o, sh, guard = 0;
      if (x.type === 'order') { o = x.items.map(function (_, i) { return i; }); sh = shuffle(o); while (sh.join() === o.join() && guard++ < 10) sh = shuffle(o); s = { order: sh, checked: false }; }
      // التصنيف: الفئات بترتيب المصدر، والعناصر تُخلط في كل محاولة (ترتيبها في البيانات قد يكشف الجواب)
      else if (x.type === 'classify') { o = x.items.map(function (_, i) { return i; }); sh = shuffle(o); while (o.length > 2 && sh.join() === o.join() && guard++ < 10) sh = shuffle(o); s = { rows: sh, picks: {}, checked: false }; }
      else s ={ picks: {}, opts: shuffle(x.pairs.map(function (p) { return p[1]; }).filter(function (v, i, arr) { return arr.indexOf(v) === i; })), checked: false };
      DR[x.id] = s;
    }
    return s;
  }
  function drillView(x, inline) {
    var s = drState(x), body = '', score = 0, total = x.type === 'match' ? x.pairs.length : x.items.length;
    if (x.type === 'order') {
      body = '<ol class="order">' + s.order.map(function (idx, pos) {
        var c = s.checked ? (idx === pos ? ' right' : ' wrong') : ''; if (s.checked && idx === pos) score++;
        return '<li class="ord' + c + '"><span class="ord-n">' + ar(pos + 1) + '</span><span class="ord-t">' + h(x.items[idx]) + '</span>' +
          '<span class="ord-btns"><button data-act="omove" data-x="' + x.id + '" data-p="' + pos + '" data-d="-1" aria-label="أعلى"' + (pos === 0 || s.checked ? ' disabled' : '') + '>' + icon('up') + '</button>' +
          '<button data-act="omove" data-x="' + x.id + '" data-p="' + pos + '" data-d="1" aria-label="أسفل"' + (pos === s.order.length - 1 || s.checked ? ' disabled' : '') + '>' + icon('down') + '</button></span></li>';
      }).join('') + '</ol>';
    } else if (x.type === 'classify') {
      // صف لكل عنصر، وأمامه قائمة بالفئات مرقمة بترتيبها؛ والفئة الواحدة تتكرر
      var cats = x.categories.map(function (c) { return { v: c, label: c }; });
      body = '<div class="match clsf"><div class="match-head"><span>' + h(x.left || '') + '</span><span>' + h(x.right || '') + '</span></div>' + s.rows.map(function (i) {
        var it = x.items[i], v = s.picks[i], c = s.checked ? (v === it[1] ? ' right' : ' wrong') : ''; if (s.checked && v === it[1]) score++;
        return '<div class="mrow' + c + '"><span>' + ltrParen(h(it[0])) + '</span>' + dd({ chg: 'mpick', data: { x: x.id, i: i }, label: 'فئة ' + it[0], value: v, disabled: s.checked, items: cats }) + (s.checked && v !== it[1] ? '<span class="fix small">الصواب: ' + h(it[1]) + '</span>' : '') + '</div>';
      }).join('') + '</div>';
    } else {
      body = '<div class="match"><div class="match-head"><span>' + h(x.left || '') + '</span><span>' + h(x.right || '') + '</span></div>' + x.pairs.map(function (p, i) {
        var v = s.picks[i], c = s.checked ? (v === p[1] ? ' right' : ' wrong') : ''; if (s.checked && v === p[1]) score++;
        return '<div class="mrow' + c + '"><span>' + h(p[0]) + '</span>' + dd({ chg: 'mpick', data: { x: x.id, i: i }, label: 'مقابل ' + p[0], value: v, disabled: s.checked, items: s.opts.map(function (op) { return { v: op, label: op }; }) }) + (s.checked && v !== p[1] ? '<span class="fix small">الصواب: ' + h(p[1]) + '</span>' : '') + '</div>';
      }).join('') + '</div>';
    }
    var ready = x.type === 'order' || Object.keys(s.picks).length === total;
    var foot = s.checked ? '<p class="verdict ' + (score === total ? 'ok' : 'no') + '">' + h(score) + ' من ' + h(total) + ' في موضعها الصحيح.</p><div class="actions"><button data-act="dreset" data-x="' + x.id + '">أعد المحاولة</button>' + srcs(x.pages || [x.page]) + '</div>'
      : '<div class="actions"><button class="primary" data-act="dcheck" data-x="' + x.id + '"' + (ready ? '' : ' disabled') + '>تحقق</button>' + srcs(x.pages || [x.page]) + '</div>';
    var th = TH[x.theory];
    return '<section class="' + (inline ? 'drill inline' : 'panel drill') + '" data-drill="' + x.id + '">' + (inline ? '' : '<div class="map-head"><h3>' + h(x.title) + '</h3>' + (route.scope === 'all' ? '<span class="chip">' + h(th.short || th.title) + '</span>' : '') + '</div>') +
      '<p class="small">' + h(x.prompt) + '</p>' + body + foot + '</section>';
  }
  var DRILLIDX = {};
  function findDrill(id) {
    if (DRILLIDX[id]) return DRILLIDX[id];
    var x = B.exercises.filter(function (e) { return e.id === id; })[0];
    if (!x) B.theories.forEach(function (t) { if (t.stages && t.stages.items) stageDrills(t).forEach(function (d) { if (d.id === id) x = d; }); });
    return (DRILLIDX[id] = x);
  }

  /* —— ٧. أي نظرية؟ (في نطاق كل النظريات) —— */
  var WH = { i: null }, WHORD = null;
  function whichList() {
    if (WHORD) return WHORD;
    var a = B.which.slice(), seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    for (var k = 1; k < a.length; k++) if (a[k].theory === a[k - 1].theory) for (var m = k + 1; m < a.length; m++) if (a[m].theory !== a[k - 1].theory) { var u = a[k]; a[k] = a[m]; a[m] = u; break; }
    return (WHORD = a);
  }
  function whichTab() {
    var list = whichList(), ans = bget('which', {}), n = list.length;
    var answered = list.filter(function (x) { return ans[x.id]; }), right = answered.filter(function (x) { return ans[x.id].ok; }).length;
    if (WH.i == null || WH.i >= n) { WH.i = 0; for (var i = 0; i < n; i++) if (!ans[list[i].id]) { WH.i = i; break; } }
    var x = list[WH.i], a = ans[x.id], done = !!a, t = TH[x.theory];
    var opts = B.theories.map(function (o) {
      var c = done ? (o.id === x.theory ? ' right' : (o.id === a.pick ? ' wrong' : ' dim')) : '';
      return '<button class="opt' + c + '" data-act="whpick" data-t="' + o.id + '"' + (done ? ' disabled' : '') + '><span class="t-num sm">' + h(o.n) + '</span> <span>' + h(o.short || o.title) + '</span></button>';
    }).join('');
    var res = done ? '<p class="verdict ' + (a.ok ? 'ok' : 'no') + '">' + (a.ok ? 'أصبت: ' : 'الصواب: ') + h(t.title) + '. ' + (x.pages ? srcs(x.pages) : src(x.page)) + '</p>' + (x.note ? '<p class="note">' + h(x.note) + '</p>' : '') : '';
    var acts = '<div class="actions">' + (done ? '<button class="primary" data-act="whnav" data-d="1">العبارة التالية</button>' : '') +
      '<button data-act="whnav" data-d="-1">السابقة</button>' + (done ? '' : '<button data-act="whnav" data-d="1">تخطَّها</button>') +
      (done && !a.ok ? '<button data-act="whretry">أعد المحاولة</button>' : '') + '</div>';
    return '<p class="small lead">تظهر عبارة من ' + h(SW()) + '، فاختر النظرية التي وردت في قسمها. أجبت عن ' + h(answered.length) + ' من ' + h(n) + (answered.length ? '، صحيحها ' + h(right) : '') + '.' +
      (answered.length === n ? ' <button class="row-link" data-act="whreset">ابدأ جولة جديدة</button>' : '') + '</p>' +
      '<section class="panel which"><div class="qhead"><span class="counter">العبارة ' + h(WH.i + 1) + ' من ' + h(n) + '</span></div>' +
      '<p class="qtext">' + h(x.text) + '</p><div class="opts">' + opts + '</div>' + res + acts + '</section>';
  }

  /* ———— بنك الأسئلة ————
     ثلاث طرائق: جولات من ١٠ (سؤال واحد على الشاشة)، وتدرّب بحرية (شبكة أرقام الأسئلة)، ومراجعة بالإجابات.
     السجل هو سجل «التدريب والتمارين» نفسه (answers)، والمعتبر آخر إجابة لكل سؤال.
     التصفية في الذاكرة، ولقطة الأسئلة المصفّاة لا تتغير بالإجابة حتى تتغير التصفية، فلا يختفي السؤال تحت يد الطالب. */
  var BST = { cat: '', status: '', snap: null };   // النظرية من شريط «النظرية» (route.scope)
  var BPICK = {};   // البديل المختار قبل التحقق
  var RE = {};      // أسئلة طُلبت إعادتها في التدرب الحر
  var BMODES = [['round', 'جولات من ١٠'], ['free', 'تدرّب بحرية'], ['review', 'مراجعة بالإجابات']];
  var BSTATUS = [['', 'جميع الأسئلة'], ['new', 'لم أجب عنها'], ['wrong', 'أخطأت فيها'], ['ok', 'أصبت فيها']];
  function bankUi() { var u = bget('bank', null); return u && typeof u === 'object' ? u : { mode: 'round', cur: null }; }
  function bankSig() { return [route.scope, BST.cat, BST.status].join('|'); }
  function statusOk(q, a) { var s = a[q.id]; return !BST.status || (BST.status === 'new' ? !s : BST.status === 'wrong' ? s && !s.ok : s && s.ok); }
  function bankPool() {
    var sig = bankSig();
    if (!BST.snap || BST.snap.sig !== sig) {
      var a = answers();
      BST.snap = { sig: sig, ids: qsOf(route.scope).filter(function (q) { return (!BST.cat || q.cat === BST.cat) && statusOk(q, a); }).map(function (q) { return q.id; }) };
    }
    return BST.snap.ids.map(function (id) { return QID[id]; }).filter(Boolean);
  }
  function record(q, p) { var all = answers(); all[q.id] = { c: p, ok: p === q.correct, t: Date.now() }; bset('answers', all); }
  function srcLong(p) { return p ? '<button class="sourcebtn" data-act="src" data-p="' + p + '">راجع الأصل، ' + pg(p) + '</button>' : ''; }
  function whyNotRow(q, i) { return '<p class="why-not"><strong>لماذا ليس «' + h(q.options[i]) + '»؟</strong> ' + h(whyNot(q, i)) + '</p>'; }
  function qFeedback(q, pick) {
    var ok = pick === q.correct, th = TH[q.theory];
    return '<div class="explain fb ' + (ok ? 'ok' : 'no') + '" role="status"><p class="verdict">' + (ok ? '✓ إجابة صحيحة' : '✗ إجابة غير صحيحة') + '</p>' +
      (ok ? '' : '<p><strong>الإجابة الصحيحة (' + LETTERS[q.correct] + '):</strong> ' + h(q.options[q.correct]) + '</p>') +
      '<p><strong>التعليل:</strong> ' + h(q.why) + '</p>' + (ok ? '' : whyNotRow(q, pick)) +
      '<div class="src-row">' + srcLong(q.page) + '<span class="small">' + h(th.title) + '</span></div></div>';
  }
  function bankCard(q, o) {
    // o: {num, total, revealed, pick, sel, dots, checkAct}
    var th = TH[q.theory];
    var opts = q.options.map(function (op, i) {
      var cls = '', mark = '';
      if (o.revealed) {
        if (i === q.correct) { cls = ' right'; mark = '<span class="mark">✓ الإجابة الصحيحة</span>'; }
        else if (i === o.pick) { cls = ' wrong'; mark = '<span class="mark">✗ اختيارك</span>'; }
        else cls = ' dim';
      } else if (o.sel === i) cls = ' sel';
      return '<button class="opt' + cls + '" data-act="bpick" data-q="' + q.id + '" data-i="' + i + '"' + (o.revealed ? ' disabled' : '') + ' aria-pressed="' + (!o.revealed && o.sel === i) + '"><span class="letter">' + LETTERS[i] + '</span><span class="otext">' + h(op) + '</span>' + mark + '</button>';
    }).join('');
    var cat = B.categories && B.categories[q.cat] ? '<span class="chip">' + h(B.categories[q.cat]) + '</span>' : '';
    return '<section class="panel qcard bq">' + (o.dots || '') +
      '<div class="qhead"><span class="counter">سؤال ' + h(o.num) + ' من ' + h(o.total) + '</span><span class="chip">' + h(th.short || th.title) + '</span>' + cat + '</div>' +
      '<p class="qtext" tabindex="-1">' + h(q.q) + '</p><div class="opts">' + opts + '</div>' +
      (o.revealed ? qFeedback(q, o.pick)
        : '<div class="actions"><button class="primary" data-act="' + o.checkAct + '" data-q="' + q.id + '"' + (o.sel == null ? ' disabled' : '') + '>' + icon('check') + ' تحقق من الإجابة</button>' + (o.sel == null ? '<span class="small">اختر بديلًا أولًا.</span>' : '') + '</div>') +
      '</section>';
  }
  function bankTab() {
    var ui = bankUi(), pool = bankPool(), a = answers();
    var mode = ui.mode === 'free' || ui.mode === 'review' ? ui.mode : 'round';
    var seg = '<div class="seg bmodes" role="group" aria-label="طريقة التدريب">' + BMODES.map(function (m) { return '<button class="' + (mode === m[0] ? 'on' : '') + '" aria-pressed="' + (mode === m[0]) + '" data-act="bmode" data-m="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>';
    var cItems = [{ v: '', label: 'كل الفئات', all: true }].concat(Object.keys(B.categories || {}).map(function (k) { return { v: k, label: B.categories[k] }; }));
    var sItems = BSTATUS.map(function (s) { return { v: s[0], label: s[1], all: !s[0] }; });
    var tools = '<div class="toolbar btools">' + dd({ chg: 'bankc', label: 'الفئة', value: BST.cat || '', items: cItems }) + dd({ chg: 'bankst', label: 'حالة الأسئلة', value: BST.status || '', items: sItems }) + '</div>';
    var done = pool.filter(function (q) { return a[q.id]; }), right = done.filter(function (q) { return a[q.id].ok; });
    var count = pool.length ? '<p class="small bcount" aria-live="polite"><strong>' + countWord(pool.length, 'سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالًا') + '</strong> في هذا الاختيار' + (done.length ? '، أجبت عن ' + h(done.length) + '، صحيحها ' + h(right.length) : '') + '.</p>' : '';
    var lead = mode === 'review' ? 'الأسئلة بإجاباتها دفعة واحدة للمراجعة السريعة، ومع كل سؤال تعليل الصواب وسبب خطأ كل بديل.'
      : 'سؤال واحد على الشاشة. اختر بديلًا ثم اضغط «تحقق من الإجابة»، فيظهر التعليل، ومعه سبب خطأ البديل إن أخطأت. والسجل هو سجل «التدريب والتمارين» نفسه، والمعتبر آخر إجابة لكل سؤال.';
    var body = !pool.length ? bankEmpty() : mode === 'round' ? roundView(pool) : mode === 'free' ? freeView(pool, ui) : pool.map(function (q, i) { return reviewItem(q, { num: i + 1, pick: a[q.id] ? a[q.id].c : null, practice: true }); }).join('');
    return '<p class="small lead">' + lead + '</p>' + seg + tools + count + body;
  }
  function bankEmpty() {
    var msg = BST.status === 'wrong' ? 'لا أسئلة أخطأت فيها في هذا الاختيار. والمعتبر آخر إجابة لك عن السؤال.'
      : BST.status === 'new' ? 'أجبت عن كل أسئلة هذا الاختيار. اختر «جميع الأسئلة» لمراجعتها.'
      : BST.status === 'ok' ? 'لا أسئلة أصبت فيها في هذا الاختيار بعد.'
      : 'لا أسئلة من هذه الفئة في هذا النطاق. جرّب «كل الفئات».';
    return '<div class="panel empty-box"><p>' + msg + '</p><button data-act="bclear">اعرض جميع الأسئلة</button></div>';
  }
  /* — الجولات — */
  function roundOrder(list) {
    var a = answers();
    return shuffle(list.filter(function (q) { return !a[q.id]; }))
      .concat(shuffle(list.filter(function (q) { return a[q.id] && !a[q.id].ok; })), shuffle(list.filter(function (q) { return a[q.id] && a[q.id].ok; })));
  }
  function makeRound(ids) { return { ids: ids, i: 0, res: {}, pick: {}, done: false, sig: bankSig() }; }
  function curRound(pool) {
    var r = bget('bankround', null);
    if (r && (!r.ids || !r.ids.length || r.sig !== bankSig() || r.ids.some(function (id) { return !QID[id]; }))) r = null;
    if (!r) { r = makeRound(roundOrder(pool).slice(0, 10).map(function (q) { return q.id; })); bset('bankround', r); }
    return r;
  }
  function roundView(pool) {
    var r = curRound(pool);
    if (r.done) return roundEnd(r);
    var q = QID[r.ids[r.i]], revealed = r.res[q.id] !== undefined, n = r.ids.length, last = r.i === n - 1;
    var dots = '<div class="rdots" aria-hidden="true">' + r.ids.map(function (id, i) { return '<span class="rdot' + (r.res[id] === true ? ' ok' : r.res[id] === false ? ' no' : '') + (i === r.i ? ' cur' : '') + '"></span>'; }).join('') + '</div>';
    return '<p class="small">جولة من ' + countWord(n, 'سؤال واحد', 'سؤالين', 'أسئلة', 'سؤالًا') + ': ما لم تجب عنه أولًا، ثم ما أخطأت فيه، ثم ما أصبت فيه.</p>' +
      bankCard(q, { num: r.i + 1, total: n, revealed: revealed, pick: r.pick[q.id], sel: BPICK[q.id], dots: dots, checkAct: 'rcheck' }) +
      '<div class="actions qnav"><button data-act="rstep" data-d="-1"' + (r.i === 0 ? ' disabled' : '') + '>السابق</button>' +
      (last ? '<button class="primary" data-act="rend">أنهِ الجولة</button>' : '<button' + (revealed ? ' class="primary"' : '') + ' data-act="rstep" data-d="1">التالي</button>') +
      '<button data-act="go" data-h="' + actHash(q.theory, 'card') + '">راجع النظرية</button></div>';
  }
  function roundEnd(r) {
    var ok = r.ids.filter(function (id) { return r.res[id] === true; }), bad = r.ids.filter(function (id) { return r.res[id] === false; });
    var skip = r.ids.length - ok.length - bad.length;
    return '<section class="panel round-end"><h2>أنهيت الجولة: أصبت في ' + h(ok.length) + ' من ' + h(r.ids.length) + '</h2><p>' +
      (skip ? 'تخطيت ' + countWord(skip, 'سؤالًا واحدًا', 'سؤالين', 'أسئلة', 'سؤالًا') + ' دون إجابة. ' : '') +
      (bad.length === 1 ? 'أخطأت في سؤال واحد، وهو معروض أدناه مع إجابته الصحيحة وتعليله.' : bad.length ? 'أخطأت في ' + countWord(bad.length, '', 'سؤالين', 'أسئلة', 'سؤالًا') + '، وهي معروضة أدناه مع إجاباتها الصحيحة وتعليلها.' : 'لا أخطاء في هذه الجولة.') + '</p>' +
      '<div class="actions"><button class="primary" data-act="rnew">جولة أخرى</button>' + (bad.length ? '<button data-act="rwrong">أعد أخطاء الجولة (' + h(bad.length) + ')</button>' : '') + '</div></section>' +
      bad.map(function (id) { return reviewItem(QID[id], { num: r.ids.indexOf(id) + 1, pick: r.pick[id] }); }).join('');
  }
  /* — التدرب الحر — */
  function freeView(pool, ui) {
    var a = answers(), idx = -1;
    for (var k = 0; k < pool.length; k++) if (pool[k].id === ui.cur) idx = k;
    if (idx < 0) { idx = 0; ui.cur = pool[0].id; bset('bank', ui); }
    var q = pool[idx], s = a[q.id], revealed = !!s && !RE[q.id];
    var grid = '<div class="numgrid" aria-label="الانتقال إلى سؤال">' + pool.map(function (x, i) {
      var y = a[x.id];
      return '<button class="num' + (y ? (y.ok ? ' ok' : ' no') : '') + (i === idx ? ' cur' : '') + '" data-act="fjump" data-q="' + x.id + '"' + (i === idx ? ' aria-current="true"' : '') + ' aria-label="سؤال ' + ar(i + 1) + (y ? (y.ok ? '، صحيح' : '، خطأ') : '، لم يُجب') + '">' + ar(i + 1) + '</button>';
    }).join('') + '</div>';
    return bankCard(q, { num: idx + 1, total: pool.length, revealed: revealed, pick: s && s.c, sel: BPICK[q.id], checkAct: 'fcheck' }) +
      '<div class="actions qnav"><button data-act="fjump" data-q="' + (idx > 0 ? pool[idx - 1].id : '') + '"' + (idx === 0 ? ' disabled' : '') + '>السابق</button>' +
      '<button' + (revealed ? ' class="primary"' : '') + ' data-act="fjump" data-q="' + (idx < pool.length - 1 ? pool[idx + 1].id : '') + '"' + (idx === pool.length - 1 ? ' disabled' : '') + '>التالي</button>' +
      '<button data-act="frand"' + (pool.length < 2 ? ' disabled' : '') + '>سؤال عشوائي</button>' +
      (revealed ? '<button data-act="fretry" data-q="' + q.id + '">أجب مرة أخرى</button>' : '') +
      '<button data-act="go" data-h="' + actHash(q.theory, 'card') + '">راجع النظرية</button></div>' + grid;
  }
  /* — المراجعة بالإجابات، وأخطاء الجولة — */
  function reviewItem(q, o) {
    var th = TH[q.theory], has = o.pick != null, ok = has && o.pick === q.correct;
    var status = !has ? (o.practice ? 'لم تُجب عنه بعد' : 'لم تُجب عنه') : ok ? '✓ أصبت فيه' : '✗ أخطأت فيه';
    var others = [0, 1, 2, 3].filter(function (i) { return i < q.options.length && i !== q.correct && i !== o.pick; });
    var cat = B.categories && B.categories[q.cat] ? '<span class="chip">' + h(B.categories[q.cat]) + '</span>' : '';
    return '<article class="panel review' + (has ? (ok ? ' r-ok' : ' r-no') : '') + '"><div class="qhead"><span class="counter">' + h(o.num) + '</span><span class="chip">' + h(th.short || th.title) + '</span>' + cat +
      '<span class="small ' + (has ? (ok ? 'ok-t' : 'no-t') : '') + '">' + status + '</span></div>' +
      '<p class="qtext">' + h(q.q) + '</p><ol class="bank-opts">' + q.options.map(function (op, i) {
        return '<li class="' + (i === q.correct ? 'right' : i === o.pick ? 'wrong' : '') + '"><span class="letter">' + LETTERS[i] + '</span> ' + h(op) + (i === q.correct ? ' <strong>(الصحيحة)</strong>' : i === o.pick ? ' <strong>(اختيارك)</strong>' : '') + '</li>';
      }).join('') + '</ol>' +
      '<p><strong>التعليل:</strong> ' + h(q.why) + '</p>' + (has && !ok ? whyNotRow(q, o.pick) : '') +
      (others.length ? '<details class="why-more"><summary>' + (has && !ok ? 'ولماذا ليس البديلان الآخران؟' : 'لماذا ليست البدائل الأخرى؟') + '</summary>' + others.map(function (i) { return whyNotRow(q, i); }).join('') + '</details>' : '') +
      '<div class="src-row">' + srcLong(q.page) + '</div></article>';
  }

  /* ———— عن الموقع ———— */
  function aboutPage() {
    return '<p class="eyebrow">عن الموقع</p><h1>مسار النظريات</h1>' +
      '<div class="panel"><p>موقع للمذاكرة الذاتية، يجمع النظريات وأعلامها من مذكرات المقررات وكتبها. كل كتاب فيه مجموعة نظريات من مصدر واحد: مذكرة مقرر أو فصل من كتابه، ولكل نظرية أنشطتها.</p>' +
      '<p>المحتوى منقول من نص المصدر وحده، ولكل عنصر رقم صفحته وزر يفتح صورتها. الأخطاء الطباعية تُنقل كما وردت وتُسجَّل. والمواقف التطبيقية صياغات تعليمية من الموقع، وجوابها نص المصدر.</p>' +
      '<p>إذا تكررت نظرية في أكثر من مقرر عُرضت في كل كتاب بنص مصدره، مع رابط بين الموضعين.</p>' +
      '<p>«مدقق» تعني أن المحتوى قوبل بصور صفحات المصدر على يد مراجعين مستقلين من نماذج الذكاء الاصطناعي، ولم يراجعه متخصص بشري بعد.</p>' +
      '<p>تقدّمك محفوظ على هذا الجهاز وحده' + (storageOk ? '' : '، والتخزين معطّل الآن في متصفحك، فلن يبقى التقدم بعد إغلاق الصفحة') + '.</p></div>' +
      (B ? '<div class="panel"><h2>' + h(B.title) + '</h2><p class="small">' + h(B.source.course) + '، ' + h(B.source.chapter) + '، ' + h(B.source.pagesLabel) + '. ' + h(B.source.note || '') + '</p>' +
        (ASKRESET ? '<div class="explain no"><p class="verdict">سيُمسح تقدّمك كله في هذا الكتاب على هذا الجهاز. هل تريد المتابعة؟</p><div class="actions"><button class="primary" data-act="reset">نعم، امسح تقدّمي</button><button data-act="noreset">تراجع</button></div></div>'
          : '<button data-act="askreset">امسح تقدّمي في هذا الكتاب</button>') + '</div>' : '');
  }

  /* ———— عارض الصفحات ———— */
  var dlg = document.getElementById('pageDlg'), curPage = null;
  function showPage(p) {
    curPage = p;
    document.getElementById('pageTitle').textContent = SW() + '، ' + pg(p);
    dlg.setAttribute('aria-label', 'صفحة من ' + SW());
    var img = document.getElementById('pageImg');
    img.src = 'books/' + B.id + '/pages/p-' + p + '.webp';
    img.alt = 'صورة الصفحة ' + ar(p) + ' من ' + SW();
  }
  function openPage(p) {
    if (!B || B.pages.indexOf(p) < 0) return;
    showPage(p);
    if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
  }
  function stepPage(d) { var i = B.pages.indexOf(curPage) + d; if (i >= 0 && i < B.pages.length) showPage(B.pages[i]); }

  /* ———— الأحداث ———— */
  function rerender(keepFocusSel) {
    var y = window.scrollY;
    main.innerHTML = route.page === 'about' ? aboutPage() : actPage();
    if (route.page === 'act') side.innerHTML = sidePanel(null);
    afterRender();
    window.scrollTo(0, y);
    if (keepFocusSel) { var el = main.querySelector(keepFocusSel); if (el) el.focus({ preventScroll: true }); }
  }
  function curItemFor(key) {
    if (key.indexOf('cases:') === 0) { var l = casesOf(key.slice(6)); return { list: l, store: 'cases' }; }
    return { list: qsOf(key.slice(2)), store: 'answers' };
  }
  var ACT = {
    go: function (el) { go(el.getAttribute('data-h')); },
    actstoggle: function () { setActs(!ACTS.open); },
    src: function (el) { openPage(+el.getAttribute('data-p')); },
    pgstep: function (el) { stepPage(+el.getAttribute('data-d')); },
    pgclose: function () { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); },
    foldall: function (el) {
      var p = el.getAttribute('data-p');
      var ds = main.querySelectorAll('details[data-fold^="' + p + ':"]');
      var open = ![].every.call(ds, function (d) { return d.open; });
      [].forEach.call(ds, function (d) { d.open = open; FOLD[d.getAttribute('data-fold')] = open; });
      syncFoldAll();
    },
    reveal: function (el) { OPENED[el.getAttribute('data-k')] = 1; rerender(); },
    rate: function (el) { var s = selfState(); s[el.getAttribute('data-k')] = el.getAttribute('data-r'); bset('self', s); rerender(); },
    node: function (el) { var k = el.getAttribute('data-k'), i = +el.getAttribute('data-i'); MAPSEL[k] = MAPSEL[k] === i ? null : i; rerender(); },
    stmode: function (el) { STMODE[el.getAttribute('data-t')] = el.getAttribute('data-m'); rerender(); },
    whomore: function () { WHO.shown++; rerender(); },
    whopick: function (el) { WHO.pick = el.getAttribute('data-n'); if (WHO.pick === WHO.name) { var b = bget('who', {}); if (!b[WHO.name] || WHO.shown < b[WHO.name]) b[WHO.name] = WHO.shown; bset('who', b); } rerender(); },
    whonext: function () { WHO = newWho(route.scope); rerender(); },
    whpick: function (el) { var x = whichList()[WH.i], all = bget('which', {}), p = el.getAttribute('data-t'); all[x.id] = { pick: p, ok: p === x.theory, t: Date.now() }; bset('which', all); rerender(); },
    whnav: function (el) { var n = whichList().length; WH.i = (WH.i + (+el.getAttribute('data-d')) + n) % n; rerender(); },
    whretry: function () { var all = bget('which', {}); delete all[whichList()[WH.i].id]; bset('which', all); rerender(); },
    whreset: function () { bset('which', {}); WH.i = null; rerender(); },
    pmode: function (el) { PMODE[route.scope] = el.getAttribute('data-m'); rerender(); },
    fmode: function (el) { FMODE[route.scope] = el.getAttribute('data-m'); rerender(); },
    pick: function (el) { QS[el.getAttribute('data-k')].pick = +el.getAttribute('data-i'); rerender(); },
    check: function (el) {
      var key = el.getAttribute('data-k'), st = QS[key], c = curItemFor(key), x = c.list[st.i];
      if (st.pick == null) return;
      var all = bget(c.store, {}); all[x.id] = { c: st.pick, ok: st.pick === x.correct, t: Date.now() }; bset(c.store, all); st.pick = null; rerender();
    },
    retry: function (el) { var key = el.getAttribute('data-k'), st = QS[key], c = curItemFor(key), x = c.list[st.i]; var all = bget(c.store, {}); delete all[x.id]; bset(c.store, all); rerender(); },
    qstep: function (el) { var key = el.getAttribute('data-k'), st = QS[key]; st.i = Math.max(0, Math.min(st.n - 1, st.i + (+el.getAttribute('data-d')))); st.pick = null; rerender('.qtext'); },
    qjump: function (el) { var st = QS[el.getAttribute('data-k')]; st.i = +el.getAttribute('data-i'); st.pick = null; rerender('.qtext'); },
    omove: function (el) { var x = findDrill(el.getAttribute('data-x')), s = drState(x), p = +el.getAttribute('data-p'), q = p + (+el.getAttribute('data-d')); var t = s.order[p]; s.order[p] = s.order[q]; s.order[q] = t; rerender('[data-drill="' + x.id + '"] [data-p="' + q + '"][data-d="' + el.getAttribute('data-d') + '"]'); },
    dcheck: function (el) { var x = findDrill(el.getAttribute('data-x')), s = drState(x); s.checked = true; if (x.id.indexOf('st-') !== 0) { var d = drills(); d[x.id] = { t: Date.now() }; bset('drills', d); } rerender(); },
    dreset: function (el) { drState(findDrill(el.getAttribute('data-x')), true); rerender(); },
    bmode: function (el) { var u = bankUi(); u.mode = el.getAttribute('data-m'); bset('bank', u); rerender(); },
    bpick: function (el) { BPICK[el.getAttribute('data-q')] = +el.getAttribute('data-i'); rerender(); },
    bclear: function () { BST.cat = ''; BST.status = ''; rerender(); },
    rcheck: function (el) {
      var id = el.getAttribute('data-q'), q = QID[id], p = BPICK[id], r = bget('bankround', null);
      if (p == null || !q || !r) return;
      r.res[id] = p === q.correct; r.pick[id] = p; bset('bankround', r); record(q, p); delete BPICK[id]; rerender();
    },
    rstep: function (el) { var r = bget('bankround', null); if (!r) return; r.i = Math.max(0, Math.min(r.ids.length - 1, r.i + (+el.getAttribute('data-d')))); bset('bankround', r); rerender('.qtext'); },
    rend: function () { var r = bget('bankround', null); if (!r) return; r.done = true; bset('bankround', r); rerender(); },
    rnew: function () { bset('bankround', null); BST.snap = null; rerender(); },
    rwrong: function () { var r = bget('bankround', null); if (!r) return; var bad = r.ids.filter(function (id) { return r.res[id] === false; }); var n = makeRound(shuffle(bad)); n.sig = r.sig; bset('bankround', n); rerender(); },
    fcheck: function (el) { var id = el.getAttribute('data-q'), q = QID[id], p = BPICK[id]; if (p == null || !q) return; record(q, p); delete BPICK[id]; delete RE[id]; rerender(); },
    fjump: function (el) { var id = el.getAttribute('data-q'); if (!id) return; var u = bankUi(); u.cur = id; bset('bank', u); rerender('.qtext'); },
    frand: function () { var u = bankUi(), others = bankPool().filter(function (q) { return q.id !== u.cur; }); if (!others.length) return; u.cur = others[Math.floor(Math.random() * others.length)].id; bset('bank', u); rerender('.qtext'); },
    fretry: function (el) { var id = el.getAttribute('data-q'); RE[id] = 1; delete BPICK[id]; rerender('.qtext'); },
    askreset: function () { ASKRESET = true; rerender(); },
    noreset: function () { ASKRESET = false; rerender(); },
    reset: function () { ASKRESET = false; BST.snap = null; BPICK = {}; RE = {}; ['answers', 'cases', 'drills', 'self', 'who', 'which', 'last', 'selftest', 'bank', 'bankround'].forEach(function (k) { store.set(bk(k), null); }); render(); }
  };
  var CHG = {
    scope: function (el) { go(actHash(el.value, route.tab)); },
    selftest: function (el) { bset('selftest', el.checked); OPENED = {}; rerender(); },
    mpick: function (el) { var x = findDrill(el.getAttribute('data-x')), s = drState(x); if (el.value) s.picks[+el.getAttribute('data-i')] = el.value; else delete s.picks[+el.getAttribute('data-i')]; rerender('[data-drill="' + x.id + '"] .dd[data-i="' + el.getAttribute('data-i') + '"] .dd-btn'); },
    bankc: function (el) { BST.cat = el.value; rerender('.dd[data-dd="bankc"] .dd-btn'); },
    bankst: function (el) { BST.status = el.value; rerender('.dd[data-dd="bankst"] .dd-btn'); }
  };
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    var f = ACT[el.getAttribute('data-act')];
    if (f) { e.preventDefault(); f(el); }
  });
  document.addEventListener('change', function (e) {
    var el = e.target.closest('[data-chg]');
    if (!el) return;
    var k = el.getAttribute('data-chg');
    if (CHG[k]) CHG[k](el);
  });
  // القوائم المنسدلة: الفتح والاختيار بالفأرة واللمس، والإغلاق بالنقر خارجها
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.dd-btn');
    if (b) { var d = b.parentNode; if (d.classList.contains('open')) ddClose(d, true); else ddOpen(d); return; }
    var li = e.target.closest('.dd-opt');
    if (li) { ddPick(li.closest('.dd'), li); return; }
    if (DDOPEN && !DDOPEN.contains(e.target)) ddClose(DDOPEN);
  });
  // ولوحة المفاتيح: الأسهم وHome وEnd للتنقل، وEnter أو المسافة للاختيار، وEsc للإغلاق
  document.addEventListener('keydown', function (e) {
    var t = e.target, k = e.key;
    if (!t.closest) return;
    var b = t.closest('.dd-btn');
    if (b && (k === 'ArrowDown' || k === 'ArrowUp')) { e.preventDefault(); ddOpen(b.parentNode); return; }
    if (!t.classList.contains('dd-list')) return;
    var d = t.closest('.dd'), opts = ddOpts(d, true), a = d.querySelector('.dd-opt.act'), i = opts.indexOf(a);
    if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Home' || k === 'End' || k === 'PageDown' || k === 'PageUp') {
      e.preventDefault();
      var j = k === 'Home' ? 0 : k === 'End' ? opts.length - 1 : k === 'ArrowDown' ? i + 1 : k === 'ArrowUp' ? i - 1 : k === 'PageDown' ? i + 5 : i - 5;
      ddActive(d, opts[Math.max(0, Math.min(opts.length - 1, j))]);
    } else if (k === 'Enter' || k === ' ') { e.preventDefault(); ddPick(d, a); }
    else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); ddClose(d, true); }
    else if (k === 'Tab') ddClose(d, true);
  }, true);
  document.addEventListener('toggle', function (e) { var el = e.target; if (el.getAttribute && el.getAttribute('data-fold')) { FOLD[el.getAttribute('data-fold')] = el.open; syncFoldAll(); } }, true);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) ACT.pgclose(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && ACTS.open && !dlg.open) { setActs(false, true); return; }
    if (dlg.open && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { stepPage(e.key === 'ArrowLeft' ? 1 : -1); e.preventDefault(); }
  });
  window.addEventListener('hashchange', render);
  render();
})();
