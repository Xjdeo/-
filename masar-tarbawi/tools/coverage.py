# -*- coding: utf-8 -*-
"""يولّد COVERAGE.md (سجل التغطية) من البيانات: python3 tools/coverage.py"""
import json,re,subprocess,os
import sys
root=os.path.abspath(sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','books','harthi'))
d=json.loads(subprocess.run(['node','-e',"""const fs=require('fs'),vm=require('vm');const w={};w.window=w;vm.createContext(w);
['data/course.js','data/questions.js','data/notes.js'].forEach(f=>vm.runInContext(fs.readFileSync(f,'utf8'),w));console.log(JSON.stringify(w.MASAR))"""],cwd=root,capture_output=True,text=True).stdout)
cats=d['categories']
import importlib.util
_sp=importlib.util.spec_from_file_location('cm',os.path.join(root,'coverage_meta.py')); CM=importlib.util.module_from_spec(_sp); _sp.loader.exec_module(CM)
L=CM.head(d)
for u in d['units']:
    uq=[q for q in d['questions'] if q['unit']==u['id']]
    L.append(f"## {u['name']}: {u['title']} (ص {u.get('pagesLabel') or str(u['from'])+'–'+str(u['to'])})"); L.append('')
    L.append('| المحور | الصفحات | فروع الخريطة | أسئلة البنك |'); L.append('|---|---|---|---|')
    for i,t in enumerate(u['topics']):
        tq=[q['id'] for q in uq if q['topic']==i]
        pg=t.get('label') or (str(t['from']) if t['from']==t['to'] else f"{t['from']}–{t['to']}")
        L.append(f"| {t['title']} | {pg} | {len(t['nodes'])} | {', '.join(tq) if tq else '— (في الخريطة والخلاصة)'} |")
    L.append(''); L.append('المقارنات: '+'، '.join(c['title']+' ('+c['ref']+')' for c in u['comparisons'])+'.')
    L.append('الأعلام: '+('، '.join(f['name'] for f in u['figures']) if u['figures'] else 'لا يرد في الوحدة أعلام أو نظريات.')); L.append('')
L+=['## بنك الأسئلة','','| المعرّف | الفئة | الصفحة | السؤال |','|---|---|---|---|']
for q in d['questions']: L.append(f"| {q['id']} | {cats[q['cat']]} | {q['page']} | {q['q'].replace('|','/').replace('*','')} |")
L+=['','## مواضع ملتبسة أو منقولة كما وردت','']+['- '+n for n in d['auditNotes']]
L+=CM.tail(d)
open(os.path.join(root,'COVERAGE.md'),'w',encoding='utf-8').write('\n'.join(L)+'\n'); print('COVERAGE.md written')
