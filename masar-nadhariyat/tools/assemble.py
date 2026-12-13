#!/usr/bin/env python3
"""يجمع بيانات كتاب من books/<id>/_src/*.json في books/<id>/data/book.js.

الاستعمال: python3 tools/assemble.py books/nomow
يقرأ الملف النظيف إن وجد (theories_clean.json …) وإلا المنقول (migrated_*.json)،
ثم يدمج المحتوى الجديد (new_part*.json وcases.json وwhich.json) ومعلومات الكتاب (meta.json).
والكتاب الذي لا نقل فيه (مثل dhakaa) يكتب theories_clean.json كاملًا، ومعه typos.json وpreface.json،
وفئاته في meta.json، ونطاق صفحاته في meta.pageRanges (فلا تدخل البيانات صفحة خارجه وإن وُجدت صورتها).
"""
import json
import os
import sys


def load(d, *names, default=None):
    for n in names:
        p = os.path.join(d, n)
        if os.path.exists(p):
            with open(p, encoding='utf8') as f:
                return json.load(f)
    return default


def base_name(n):
    return n.split(' (')[0].strip()


def main():
    book = sys.argv[1].rstrip('/')
    src = os.path.join(book, '_src')
    meta = load(src, 'meta.json')
    theories = load(src, 'theories_clean.json', 'migrated_theories.json')
    questions = load(src, 'questions_clean.json', 'migrated_questions.json', default=[])
    exercises = load(src, 'exercises_clean.json', 'migrated_exercises.json', default=[])
    audit = load(src, 'audit_clean.json', 'migrated_audit.json', default=[])
    cats = load(src, 'migrated_categories.json', default=None) or meta.get('categories', {})
    cases = load(src, 'cases_clean.json', 'cases.json', default=[])
    which = load(src, 'which.json', default=[])
    preface = load(src, 'preface.json', default=None)
    typos = list(load(src, 'typos.json', default=[]))
    by_id = {t['id']: t for t in theories}
    for part in ('new_part1', 'new_part2'):
        d = load(src, part + '_clean.json', part + '.json')
        if not d:
            continue
        for tid, nt in d.get('theories', {}).items():
            t = by_id.get(tid)
            if not t:
                raise SystemExit('نظرية غير معروفة: ' + tid)
            if nt.get('card'):
                t['card'] = nt['card']
            if nt.get('stages'):
                t['stages'] = nt['stages']
            if nt.get('figures'):
                new_names = {base_name(f['name']) for f in nt['figures']}
                keep = [f for f in t.get('figures', []) if base_name(f['name']) not in new_names]
                t['figures'] = nt['figures'] + keep
        typos += d.get('typos', [])
    for t in theories:
        for f in t.get('figures', []):
            f.pop('compare', None)
    for q in questions:
        q.pop('oldId', None)
    for x in exercises:
        x.pop('oldId', None)
    pages = sorted(int(f[2:-5]) for f in os.listdir(os.path.join(book, 'pages')) if f.endswith('.webp'))
    if meta.get('pageRanges'):
        pages = [p for p in pages if any(a <= p <= b for a, b in meta['pageRanges'])]
    out = dict(meta)
    out.update({'pages': pages, 'categories': cats, 'theories': theories, 'questions': questions,
                'exercises': exercises, 'cases': cases, 'which': which, 'audit': audit, 'typos': typos})
    if preface:
        out['preface'] = preface
    js = ('/* مُولَّد بـ tools/assemble.py من books/%s/_src — لا تعدّله يدويًا */\n'
          'window.MT = window.MT || { books: {} };\nMT.books[%s] = %s;\n') % (
        meta['id'], json.dumps(meta['id']), json.dumps(out, ensure_ascii=False, indent=1))
    os.makedirs(os.path.join(book, 'data'), exist_ok=True)
    with open(os.path.join(book, 'data', 'book.js'), 'w', encoding='utf8') as f:
        f.write(js)
    print('theories', len(theories), 'questions', len(questions), 'exercises', len(exercises),
          'cases', len(cases), 'which', len(which), 'typos', len(typos), 'pages', len(pages))
    for t in theories:
        c = t.get('card') or {}
        print(' ', t['id'], 'card' if c else '-', 'stages' if t.get('stages') else '-',
              'figs', len(t.get('figures', [])), 'clues', sum(1 for f in t.get('figures', []) if f.get('clues')))


if __name__ == '__main__':
    main()
