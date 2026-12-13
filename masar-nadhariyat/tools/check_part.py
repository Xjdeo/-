#!/usr/bin/env python3
"""فحص ملف مخرجات وكيل استخراج قبل الدمج: python3 tools/check_part.py books/dhakaa/_src/parts/A.json

يطبع الأعداد لكل نظرية، ثم قائمة الأخطاء ERR. لا يعدّل شيئًا.
"""
import json
import re
import sys
import os

AD = '٠١٢٣٤٥٦٧٨٩'


def ar2int(s):
    return int(''.join(str(AD.index(c)) if c in AD else c for c in s))


def main():
    path = sys.argv[1]
    book = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(path))))
    meta = json.load(open(os.path.join(book, '_src', 'meta.json'), encoding='utf8'))
    ranges = meta.get('pageRanges', [])

    def in_scope(p):
        return any(a <= p <= b for a, b in ranges)

    d = json.load(open(path, encoding='utf8'))
    E = []

    def chk_text(where, t):
        if not isinstance(t, str):
            return
        if t.count('«') != t.count('»'):
            E.append(f'{where}: علامات تنصيص غير متوازنة')
        for m in re.findall(r'ص ([٠-٩]+)', t):
            n = ar2int(m)
            if not in_scope(n):
                E.append(f'{where}: إحالة إلى صفحة خارج النطاق ({n})')
        if '·' in t:
            E.append(f'{where}: نقطة وسطى')

    def walk(where, v):
        if isinstance(v, dict):
            for k, x in v.items():
                if k in ('page',) and isinstance(x, int) and not in_scope(x):
                    E.append(f'{where}.{k}: صفحة خارج النطاق ({x})')
                if k == 'pages' and isinstance(x, list):
                    for p in x:
                        if isinstance(p, int) and not in_scope(p):
                            E.append(f'{where}.pages: صفحة خارج النطاق ({p})')
                walk(f'{where}.{k}', x)
        elif isinstance(v, list):
            for i, x in enumerate(v):
                walk(f'{where}[{i}]', x)
                if isinstance(x, int) and where.endswith('nodes') is False and re.search(r'nodes\[\d+\]$', where) and i >= 2 and not in_scope(x):
                    E.append(f'{where}[{i}]: صفحة خارج النطاق ({x})')
        else:
            chk_text(where, v)

    walk('part', d)
    th = d.get('theories', {})
    ids = set()
    for kind in ('questions', 'exercises', 'cases', 'which'):
        for x in d.get(kind, []):
            if x.get('id') in ids:
                E.append(f'معرّف مكرر: {x.get("id")}')
            ids.add(x.get('id'))
            if x.get('theory') not in th:
                E.append(f'{x.get("id")}: نظرية ليست في هذا الملف ({x.get("theory")})')
    for q in d.get('questions', []):
        w = q.get('id')
        if len(q.get('options', [])) != 4:
            E.append(f'{w}: عدد البدائل ليس ٤')
        c, n = q.get('correct'), q.get('near')
        if c not in range(4) or n not in range(4) or c == n:
            E.append(f'{w}: correct/near غير صالح')
        ww = q.get('wrongWhy', {})
        for i in range(4):
            if i not in (c, n) and not ww.get(str(i)):
                E.append(f'{w}: لا تعليل للبديل {i}')
        if not q.get('why') or not q.get('nearWhy'):
            E.append(f'{w}: تعليل ناقص')
        if q.get('cat') not in meta.get('categories', {}):
            E.append(f'{w}: فئة غير معروفة {q.get("cat")}')
    for x in d.get('exercises', []):
        w = x.get('id')
        if x.get('type') == 'classify':
            cats = x.get('categories', [])
            used = {it[1] for it in x.get('items', [])}
            for it in x.get('items', []):
                if it[1] not in cats:
                    E.append(f'{w}: فئة ليست في categories: {it[1]}')
            for c in cats:
                if c not in used:
                    E.append(f'{w}: فئة بلا عنصر: {c}')
            if not 4 <= len(x.get('items', [])) <= 16:
                E.append(f'{w}: عدد العناصر خارج ٤–١٦')
        elif x.get('type') == 'match':
            if not 3 <= len(x.get('pairs', [])) <= 8:
                E.append(f'{w}: عدد الأزواج خارج ٣–٨')
        elif x.get('type') == 'order':
            if len(x.get('items', [])) < 3:
                E.append(f'{w}: ترتيب أقل من ثلاثة عناصر')
        else:
            E.append(f'{w}: نوع غير معروف {x.get("type")}')
    for c in d.get('cases', []):
        if c.get('correct') not in range(len(c.get('options', []))):
            E.append(f'{c.get("id")}: correct غير صالح')
    pos = [0, 0, 0, 0]
    for q in d.get('questions', []):
        if q.get('correct') in range(4):
            pos[q['correct']] += 1
    for tid, t in th.items():
        nq = sum(1 for q in d.get('questions', []) if q.get('theory') == tid)
        nx = sum(1 for q in d.get('exercises', []) if q.get('theory') == tid)
        nc = sum(1 for q in d.get('cases', []) if q.get('theory') == tid)
        nw = sum(1 for q in d.get('which', []) if q.get('theory') == tid)
        card = t.get('card') or {}
        nodes = sum(len(tp.get('nodes', [])) for tp in t.get('topics', []))
        print(f'{tid}: concepts {len(card.get("concepts", []))} nodes {nodes} tables {len(t.get("comparisons", []))} '
              f'stages {"yes" if t.get("stages") else "-"} figs {len(t.get("figures", []))} '
              f'q {nq} ex {nx} cases {nc} which {nw}')
        if nc != 3:
            E.append(f'{tid}: المواقف {nc} لا ٣')
        if nw != 4:
            E.append(f'{tid}: العبارات {nw} لا ٤')
        if nx < 2:
            E.append(f'{tid}: التمارين أقل من ٢')
        if nq < 5:
            E.append(f'{tid}: الأسئلة أقل من ٥ (يجوز لكاتل وحده مع ذكر السبب)')
    print('positions', pos, 'typos', len(d.get('typos', [])),
          'preface sections', len((d.get('preface') or {}).get('sections', [])))
    print('ERR', json.dumps(E, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
