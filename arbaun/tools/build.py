# -*- coding: utf-8 -*-
"""يبني بيانات موقع «الأربعون الأصولية» من مصادر الوحدات book/_src/uNN.py.
الاستعمال (من مجلد arbaun): python3 tools/build.py [--check]
المخرجات في site/books/arbaun/data/: course.js وquestions.js وexercises.js وessays.js وnotes.js.
الفحوص: البنية، وتفرد البدائل، ونطاق الصفحات، واقتباسات «» مقابل book/reference، وقرينة الطول."""
import glob, json, os, re, runpy, random, statistics, sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'book', '_src')
REF = os.path.join(ROOT, 'book', 'reference')
OUT = os.path.join(ROOT, 'site', 'books', 'arbaun', 'data')
BANK_VERSION = 1
SEED = 1446
CATS = {'rule': 'نص القاعدة ومعناها', 'aqwal': 'الأقوال والخلاف', 'adilla': 'الأدلة',
        'tatbiq': 'التطبيقات', 'istilah': 'التعريفات والمصطلحات', 'who': 'من قال؟'}
ORD = ['', 'الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة']
UNIT_NAMES = ['', 'الوحدة الأولى', 'الوحدة الثانية', 'الوحدة الثالثة', 'الوحدة الرابعة', 'الوحدة الخامسة',
              'الوحدة السادسة', 'الوحدة السابعة', 'الوحدة الثامنة']
AR = lambda n: str(n).translate(str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩'))

errors, warns = [], []

# ---------- نص المرجع للمطابقة ----------
def norm(s):
    s = re.sub(r'[ً-ْٰـۖ-ۭ]', '', s)            # التشكيل والتطويل وعلامات المصحف
    s = re.sub('[أإآٱا]', 'ا', s).replace('ى', 'ي').replace('ة', 'ه').replace('ؤ', 'و').replace('ئ', 'ي')
    s = re.sub(r'[^ء-ي]+', '', s)   # تُحذف الأرقام أيضًا: أرقام الحواشي تتخلل نص التعرف الضوئي
    return s
REFTXT = {}
for f in glob.glob(os.path.join(REF, 'p-*.txt')):
    REFTXT[int(re.search(r'p-(\d+)', f).group(1))] = norm(open(f, encoding='utf-8').read())
VERIFIED = set()
vf = os.path.join(REF, 'verified.txt')
if os.path.exists(vf):
    for line in open(vf, encoding='utf-8'):
        if '|' in line: VERIFIED.add(norm(line.split('|', 1)[1]))

def check_quotes(text, page, where):
    for qt in re.findall(r'«([^»]+)»', text or ''):
        parts = [p for p in re.split(r'…|\.\.\.', qt) if len(norm(p)) >= 6]
        for p in parts:
            n = norm(p)
            if n in VERIFIED or any(len(v) >= 20 and (n.startswith(v) or v.startswith(n)) for v in VERIFIED): continue   # طوبق بالعين على الصورة
            pages = [page - 1, page, page + 1] if page else list(REFTXT)
            if not any(n in REFTXT.get(x, '') for x in pages):
                warns.append(f'اقتباس غير مطابق ({where}، ص {page}): «{p.strip()[:70]}»')

# ---------- قراءة الوحدات ----------
units, rules_all, Q, WHO, EX, ESSAY, NOTES = [], [], [], [], [], [], []
for f in sorted(glob.glob(os.path.join(SRC, 'u*.py'))):
    ns = runpy.run_path(f)
    U = ns['UNIT']; uid = U['id']
    rules = ns.get('RULES', [])
    topics = []
    for r in rules:
        t = dict(title=f"القاعدة {ORD[r['n']] if r['n'] <= 10 else r['n']}: {r['title']}", n=r['n'], rule=r['title'],
                 from_=r['page_from'], to=r['page_to'], meaning=r.get('meaning', ''),
                 juwayni=r.get('juwayni'), juwayniPage=r.get('juwayni_page'),
                 imriti=r.get('imriti'), imritiPage=r.get('imriti_page'),
                 aqwal=r.get('aqwal', []), rajih=r.get('rajih'), apps=r.get('apps', []))
        for k in ('juwayni', 'imriti', 'meaning'):
            check_quotes(t.get(k) or '', r.get(k + '_page') or r['page_from'], f"{uid} ق{r['n']} {k}")
        for a in t['aqwal']: check_quotes(a.get('qawl', ''), a.get('page'), f"{uid} ق{r['n']} قول")
        for a in t['apps']: check_quotes(a.get('text', ''), a.get('page'), f"{uid} ق{r['n']} تطبيق")
        if t['rajih']: check_quotes(t['rajih'].get('text', ''), t['rajih'].get('page'), f"{uid} ق{r['n']} راجح")
        for n_ in r.get('notes', []): NOTES.append(f"القاعدة {AR(r['n'])}: {n_}")
        t['from'] = t.pop('from_')
        topics.append(t)
        rules_all.append(r['n'])
    if not rules:
        check_quotes(U.get('meaning', ''), U['page_from'], f'{uid} معنى')
        for a in U.get('aqwal', []): check_quotes(a.get('qawl', ''), a.get('page'), f'{uid} قول')
    if not topics:   # وحدة بلا قواعد مرقمة (المقدمة): محور واحد بعنوانها
        topics.append(dict(title=U['title'], n=0, rule=U['title'], **{'from': U['page_from']}, to=U['page_to'],
                           meaning=U.get('meaning', ''), aqwal=U.get('aqwal', []), apps=[], rajih=U.get('rajih'),
                           juwayni=None, imriti=None))
    units.append(dict(id=uid, number=U['number'], name=UNIT_NAMES[U['number']], title=U['title'],
                      subject=U.get('subject', '، '.join(t['rule'] for t in topics)),
                      **{'from': U['page_from']}, to=U['page_to'], rules=U.get('rules', []),
                      topics=topics, comparisons=[], figures=[]))
    tindex = {t['n']: i for i, t in enumerate(topics)}
    for kind, lst in (('q', ns.get('Q', [])), ('w', ns.get('WHO', []))):
        for it in lst:
            it = dict(it); it['unit'] = uid; it['topic'] = tindex.get(it.get('rule', 0), 0)
            if kind == 'w':
                it['cat'] = 'who'; it['q'] = it.pop('prompt'); it.setdefault('near', 0)
                it.setdefault('nearWhy', '')
                it['q'] = ('من القائل: ' if it.get('kind') == 'text' else 'من ذهب إلى هذا القول؟ ') + it['q']
            (Q if kind == 'q' else WHO).append(it)
    for x in ns.get('EX', []):
        x = dict(x); x['unit'] = uid; x['topic'] = tindex.get(x.get('rule', 0), 0)
        x.setdefault('prompt', 'صِل كل عنصر بما يقابله كما في المذكرة.' if x['type'] == 'match' else 'رتّب العناصر كما وردت في المذكرة.')
        if x['type'] == 'match': x.setdefault('left', 'العنصر'); x.setdefault('right', 'ما يقابله')
        EX.append(x)
    for e in ns.get('ESSAY', []):
        e = dict(e); e['unit'] = uid; e['topic'] = tindex.get(e.get('rule', 0), 0); ESSAY.append(e)
        check_quotes(e.get('model', ''), e.get('page'), f"{uid} مقالي")

# ---------- الأسئلة ----------
rng = random.Random(SEED)
allq = Q + WHO
positions = [i % 4 for i in range(len(allq))]; rng.shuffle(positions)
out, cnt = [], Counter()
longest = shortest = 0
for n, it in enumerate(allq):
    u = it['unit']; tag = 'w' if it['cat'] == 'who' else 'q'
    cnt[(u, tag)] += 1; qid = f"{u}-{tag}{cnt[(u, tag)]:02d}"
    opts = [it['a']] + list(it['d'])
    if len(opts) != 4: errors.append(f'{qid}: عدد البدائل {len(opts)}')
    if len(set(opts)) != len(opts): errors.append(f'{qid}: بدائل مكررة')
    if it['cat'] not in CATS: errors.append(f'{qid}: فئة غير معروفة {it["cat"]}')
    unit = next(x for x in units if x['id'] == u)
    if not unit['from'] <= it['page'] <= unit['to']: errors.append(f'{qid}: الصفحة {it["page"]} خارج نطاق الوحدة')
    check_quotes(it.get('why', ''), it['page'], qid)
    if it['cat'] != 'who':
        a, ds = len(it['a']), [len(x) for x in it['d']]
        longest += a > max(ds); shortest += a < min(ds)
    near_text = it['d'][it.get('near', 0)]
    ds = list(it['d']); rng.shuffle(ds); pos = positions[n]
    final = ds[:pos] + [it['a']] + ds[pos:]
    out.append(dict(id=qid, unit=u, topic=it['topic'], cat=it['cat'], page=it['page'], q=it['q'], options=final,
                    correct=final.index(it['a']), near=final.index(near_text), why=it['why'],
                    nearWhy=it.get('nearWhy', ''), status='مسودة'))

# ---------- التمارين ----------
for x in EX:
    if x['type'] == 'match':
        rights = [p[1] for p in x['pairs']]; lefts = [p[0] for p in x['pairs']]
        if len(set(rights)) != len(rights) or len(set(lefts)) != len(lefts): errors.append(f"{x['id']}: أزواج غير فريدة")
    elif x['type'] == 'order':
        if len(set(x['items'])) != len(x['items']): errors.append(f"{x['id']}: عناصر مكررة")
    else: errors.append(f"{x['id']}: نوع غير معروف")
ids = [x['id'] for x in EX]
if len(ids) != len(set(ids)): errors.append('معرفات تمارين مكررة')

if errors:
    print('أخطاء:\n' + '\n'.join(errors)); sys.exit(1)

nq = len(Q)
print(f'الوحدات {len(units)}، القواعد {len(rules_all)}، أسئلة {nq}، من قال {len(WHO)}، تمارين {len(EX)}، مقالي {len(ESSAY)}')
if nq: print(f'قرينة الطول: الجواب أطول البدائل {longest} ({longest/nq:.0%})، أقصرها {shortest} ({shortest/nq:.0%})')
print('الفئات:', dict(Counter(o['cat'] for o in out)))
if warns:
    print(f'تنبيهات الاقتباس ({len(warns)}):'); print('\n'.join(warns))
if '--check' in sys.argv: sys.exit(0)

os.makedirs(OUT, exist_ok=True)
def write(name, header, body):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as fh:
        fh.write(header + '\nwindow.MASAR = window.MASAR || {};\n' + body)
first, last = min(u['from'] for u in units), max(u['to'] for u in units)
course = dict(
    id='arbaun-usuliyya', title='الأربعون الأصولية من الورقات الجوينية', code='',
    reference='مذكرة «الأربعون الأصولية من الورقات الجوينية»', author='المؤلف غير مذكور في النسخة المتاحة',
    institution='', scope=f'القواعد ١–٢٨: ص {AR(first)}–{AR(last)}', firstPage=first, pageCount=last,
    pageNote='أرقام الصفحات هي أرقام المذكرة المطبوعة (ص ٥–١٢٤). لم تصل الصفحات ١–٤ (الغلاف)، والمقرر ينتهي عند القاعدة الثامنة والعشرين.',
    status='مسودة', orderNote='مقسمة على موضوعات القواعد بترتيبها في المذكرة',
    outsideNote='يذكر فهرس المذكرة (ص ٧–٩) القواعد الأربعين، والمقرر ينتهي عند القاعدة الثامنة والعشرين؛ فلم يُبنَ شيء على القواعد ٢٩–٤٠.',
    examPresets=[dict(label='المقرر كله', note='القواعد ١–٢٨', units=[u['id'] for u in units])],
    unitNote='كل وحدة تجمع قواعد موضوع واحد بترتيب المذكرة؛ وفي التدريب يُصفّى بالقاعدة.')
write('course.js', '/* بيانات المقرر — مولَّدة بالأمر python3 tools/build.py من book/_src؛ لا تعدّلها يدويًا. */',
      'MASAR.course = ' + json.dumps(course, ensure_ascii=False, indent=1) + ';\n'
      'MASAR.categories = ' + json.dumps(CATS, ensure_ascii=False) + ';\n'
      'MASAR.units = ' + json.dumps(units, ensure_ascii=False, indent=1) + ';\n')
write('questions.js', '/* بنك الأسئلة (اختيار من متعدد و«من قال؟») — مولَّد؛ لا تعدّله يدويًا. */',
      f'MASAR.bankVersion = {BANK_VERSION};\nMASAR.questions = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n')
write('exercises.js', '/* تمارين الترتيب والتوصيل — مولَّدة؛ لا تعدّلها يدويًا. */',
      'MASAR.exercises = ' + json.dumps(EX, ensure_ascii=False, indent=1) + ';\n')
write('essays.js', '/* الأسئلة المقالية بنماذج إجاباتها — مولَّدة؛ لا تعدّلها يدويًا. */',
      'MASAR.essays = ' + json.dumps([dict(e, id=f"{e['unit']}-e{sum(1 for x in ESSAY[:i] if x['unit'] == e['unit']) + 1:02d}") for i, e in enumerate(ESSAY)], ensure_ascii=False, indent=1) + ';\n')
write('notes.js', '/* ملاحظات على نص المذكرة — مولَّدة. */',
      'MASAR.auditNotes = ' + json.dumps(NOTES, ensure_ascii=False, indent=1) + ';\nMASAR.memoRefs = [];\n')
print('كُتبت الملفات في', os.path.relpath(OUT, ROOT))
