#!/usr/bin/env python3
"""يدمج مخرجات وكلاء الاستخراج (books/<id>/_src/parts/*.json) في ملفات المصدر النهائية.

الاستعمال: python3 tools/merge_parts.py books/dhakaa
يكتب: theories_clean.json (مرتبة بـ n)، وquestions_clean.json، وexercises_clean.json، وcases.json،
وwhich.json، وtypos.json، وpreface.json (الأقسام بترتيب SECTIONS). ويتوقف إن تكرر معرّف أو نظرية.
تنبيه: يكتب فوق هذه الملفات؛ فبعد أن تُعدَّل الملفات النهائية يدويًا لا يُعاد تشغيله.
"""
import json
import os
import sys

SECTIONS = ['definition', 'traits', 'nature', 'ei']


def dump(path, data):
    with open(path, 'w', encoding='utf8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write('\n')


def main():
    src = os.path.join(sys.argv[1].rstrip('/'), '_src')
    pdir = os.path.join(src, 'parts')
    theories, lists, sections, seen = {}, {k: [] for k in ('questions', 'exercises', 'cases', 'which', 'typos')}, {}, set()
    for name in sorted(os.listdir(pdir)):
        if not name.endswith('.json'):
            continue
        with open(os.path.join(pdir, name), encoding='utf8') as f:
            d = json.load(f)
        for tid, t in d.get('theories', {}).items():
            if tid in theories:
                raise SystemExit('نظرية مكررة: ' + tid)
            theories[tid] = t
        for k in lists:
            for x in d.get(k, []):
                if k != 'typos':
                    if x['id'] in seen:
                        raise SystemExit('معرّف مكرر: ' + x['id'])
                    seen.add(x['id'])
                lists[k].append(x)
        for s in (d.get('preface') or {}).get('sections', []):
            if s['id'] in sections:
                raise SystemExit('قسم مكرر في المدخل: ' + s['id'])
            sections[s['id']] = s
    order = sorted(theories.values(), key=lambda t: t['n'])
    rank = {t['id']: t['n'] for t in order}
    for k in ('questions', 'exercises', 'cases', 'which'):
        lists[k].sort(key=lambda x: (rank.get(x['theory'], 99), x['id']))
    lists['typos'].sort(key=lambda x: x.get('page', 0))
    dump(os.path.join(src, 'theories_clean.json'), order)
    dump(os.path.join(src, 'questions_clean.json'), lists['questions'])
    dump(os.path.join(src, 'exercises_clean.json'), lists['exercises'])
    dump(os.path.join(src, 'cases.json'), lists['cases'])
    dump(os.path.join(src, 'which.json'), lists['which'])
    dump(os.path.join(src, 'typos.json'), lists['typos'])
    dump(os.path.join(src, 'preface.json'), {'title': 'مدخل: ما الذكاء؟',
                                              'sections': [sections[s] for s in SECTIONS if s in sections]})
    print('theories', [t['id'] for t in order])
    print({k: len(v) for k, v in lists.items()}, 'preface', [s for s in SECTIONS if s in sections])


if __name__ == '__main__':
    main()
