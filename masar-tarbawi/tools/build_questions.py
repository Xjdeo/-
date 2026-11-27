# -*- coding: utf-8 -*-
"""يولّد books/<كتاب>/data/questions.js من books/<كتاب>/questions_src.py مع فحوص سلامة أساسية.
   الاستعمال: python3 tools/build_questions.py books/harthi"""
import json, random, sys, os, importlib.util
here = os.path.dirname(os.path.abspath(__file__))
book = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'books', 'harthi'))
spec = importlib.util.spec_from_file_location('qs', os.path.join(book, 'questions_src.py'))
qs = importlib.util.module_from_spec(spec); spec.loader.exec_module(qs)
Q = qs.Q
UNIT_RANGE = qs.UNIT_RANGE   # نطاق صفحات كل وحدة، معرَّف في ملف المصدر
CATS = {'definitions', 'concepts', 'distinctions', 'figures', 'applications'}
rng = random.Random(getattr(qs, 'SEED', 306))
positions = [i % 4 for i in range(len(Q))]
rng.shuffle(positions)
out, errors, counters = [], [], {}
for n, item in enumerate(Q):
    u = item['unit']; counters[u] = counters.get(u, 0) + 1
    qid = f"{u}-q{counters[u]:02d}"
    opts = [item['a']] + list(item['d'])
    if len(opts) != 4: errors.append(f'{qid}: عدد البدائل {len(opts)}')
    if len(set(opts)) != 4: errors.append(f'{qid}: بدائل مكررة')
    lo, hi = UNIT_RANGE[u]
    if not lo <= item['page'] <= hi: errors.append(f'{qid}: الصفحة {item["page"]} خارج نطاق الوحدة')
    if item['cat'] not in CATS: errors.append(f'{qid}: فئة غير معروفة')
    if item['near'] not in (0, 1, 2): errors.append(f'{qid}: near')
    near_text = item['d'][item['near']]
    distractors = list(item['d']); rng.shuffle(distractors)
    pos = positions[n]
    final = distractors[:pos] + [item['a']] + distractors[pos:]
    out.append({
        'id': qid, 'unit': u, 'topic': item['topic'], 'cat': item['cat'], 'page': item['page'],
        'q': item['q'], 'options': final, 'correct': final.index(item['a']),
        'near': final.index(near_text), 'why': item['why'], 'nearWhy': item['nearWhy'],
        'status': getattr(qs, 'STATUS', 'مدقق')
    })
if errors:
    print('\n'.join(errors)); sys.exit(1)
from collections import Counter
print('توزيع مواضع الإجابة:', Counter(o['correct'] for o in out))
print('لكل وحدة:', Counter(o['unit'] for o in out))
print('لكل فئة:', Counter(o['cat'] for o in out))
dest = os.path.join(book, 'data', 'questions.js')
with open(dest, 'w', encoding='utf-8') as f:
    f.write('/* بنك الأسئلة — %d سؤالًا اختيار من متعدد (٤ بدائل، إجابة واحدة).\n' % len(out) +
            '   مولَّد من questions_src.py بالأمر: python3 tools/build_questions.py %s — عدّل المصدر لا هذا الملف.\n' % os.path.relpath(book, os.path.join(here, '..')) +
            '   correct = رقم البديل الصحيح (من ٠)، near = أقرب بديل خاطئ، page = صفحة المذكرة المطبوعة. */\n')
    f.write('window.MASAR = window.MASAR || {};\nMASAR.bankVersion = %d;\nMASAR.questions = ' % getattr(qs, 'BANK_VERSION', 1))
    f.write(json.dumps(out, ensure_ascii=False, indent=1))
    f.write(';\n')
print('كُتب', len(out), 'سؤالًا')
