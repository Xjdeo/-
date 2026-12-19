# -*- coding: utf-8 -*-
"""يطابق كل عبارة بين «» في المحتوى والأسئلة على النص المرجعي للمذكرة، ويتحقق من رقم الصفحة المذكور معها."""
import re, os, sys, glob, json, subprocess
here=os.path.dirname(os.path.abspath(__file__)); root=os.path.abspath([a for a in sys.argv[1:] if not a.startswith('--')][0] if [a for a in sys.argv[1:] if not a.startswith('--')] else os.path.join(here,'..','books','harthi'))
REF=os.path.join(root,'reference')
sys.argv=[a for a in sys.argv]
def norm(s):
    s=re.sub(r'[ً-ْٰـ]','',s)           # تشكيل وتطويل
    s=s.translate(str.maketrans('أإآٱىۀةۃ۰۱۲۳۴۵۶۷۸۹','ااااييهه٠١٢٣٤٥٦٧٨٩'))
    s=s.replace('ـ','')
    s=re.sub(r'[\u060C\u061B\u061F\u066A-\u066D\u06D4«»()\[\]{}"\'.,:;!?\-–—…/|]',' ',s)
    s=re.sub(r'[^\w؀-ۿ]+',' ',s)
    s=re.sub(r'\b(و|ف|ب|ل)(?=\S)',r'\1',s)
    return re.sub(r'\s+',' ',s).strip()
pages={int(re.search(r'(\d+)',os.path.basename(f)).group(1)):open(f,encoding='utf-8').read() for f in glob.glob(os.path.join(REF,'p-*.txt'))}
npages={k:norm(v) for k,v in pages.items()}
# اجمع النصوص من الملفات
data=subprocess.run(['node','-e',"""const fs=require('fs'),vm=require('vm');const w={};w.window=w;vm.createContext(w);
['data/course.js','data/questions.js','data/brief.js'].filter(f=>fs.existsSync(f)).forEach(f=>vm.runInContext(fs.readFileSync(f,'utf8'),w));console.log(JSON.stringify(w.MASAR))"""],cwd=root,capture_output=True,text=True).stdout
M=json.loads(data)
items=[]  # (where, text, page_hint)
for u in M['units']:
    if u.get('note'): items.append((u['id']+' ملاحظة الوحدة',u['note'],None))
    for t in u['topics']:
        items.append((u['id']+' محور «'+t['title']+'» مقدمة',t['intro'],(t['from'],t['to'])))
        for n in t['nodes']: items.append((u['id']+' فرع «'+n[0]+'»',n[1],(n[2],n[2])))
    for c in u['comparisons']:
        for r in c['rows']:   # كل خلية وحدها، كي لا تُنسب صفحة خلية إلى اقتباس في الخلية التي تليها
            for cell in r: items.append((u['id']+' مقارنة «'+c['title']+'»',cell,None))
        if c.get('note'): items.append((u['id']+' ملاحظة مقارنة «'+c['title']+'»',c['note'],None))
    for f in u['figures']: items.append((u['id']+' علم «'+f['name']+'»',f['explain'],(f['page'],f['page'])))
for u in M['units']:   # الخلاصة المختصرة (data/brief.js) إن وُجدت
    b=(M.get('brief') or {}).get(u['id'])
    if not b: continue
    for i,x in enumerate(b.get('t') or []):
        if not x: continue
        t=u['topics'][i]
        for k in ('intro','key'): items.append((u['id']+' مختصرة «'+t['title']+'» '+k,x.get(k) or '',(t['from'],t['to'])))
        for n in x.get('items') or []: items.append((u['id']+' مختصرة «'+n[0]+'»',n[1],(n[2],n[2])))
for q in M['questions']:
    for k in ('q','why','nearWhy'): items.append((q['id']+' '+k,q[k],(q['page'],q['page'])))
# اقتباسات طابقها مراجع بالعين على صورة الصفحة لأن التعرف الضوئي أفسدها (خط مشكول أو غير واضح): reference/verified.txt بصيغة «الصفحة|النص»
VER=set()
vf=os.path.join(REF,'verified.txt')
if os.path.exists(vf):
    for line in open(vf,encoding='utf-8'):
        line=line.strip()
        if line and not line.startswith('#') and '|' in line:
            pg,qt=line.split('|',1); VER.add((int(pg),norm(qt)))
verified_used=0
miss=[]; total=0
for where,text,hint in items:
    for m in re.finditer(r'«([^»]+)»',text):
        quote=m.group(1); nq=norm(quote)
        if len(nq.split())<2: continue
        total+=1
        found=[p for p,t in npages.items() if nq in t]
        # الصفحة المذكورة صراحة قرب الاقتباس
        # الصفحة المذكورة قرب الاقتباس: أول صفحة في النافذة (القاعدة الأصلية)، أو أقرب صفحة قبله، أو أول صفحة بعده قبل أي اقتباس آخر.
        # يكفي أن تطابق إحداها؛ والمدى «ص ٨٨–٨٩» يقبل أي صفحة فيه. (المذكرات تكتب «ص ٤: «…»» و«…» (ص ٤) كلتيهما)
        D=str.maketrans('٠١٢٣٤٥٦٧٨٩','0123456789'); PR=r'ص ([٠-٩\d]+)(?:\s*[–-]\s*([٠-٩\d]+))?'
        def rng(pm):
            a=int(pm.group(1).translate(D)); b=int(pm.group(2).translate(D)) if pm.group(2) else a
            return set(range(a,b+1)) if 0<=b-a<=10 else {a}
        cands=[]
        pm=re.search(PR,text[max(0,m.start()-40):m.end()+25])
        if pm: cands.append(pm)
        bf=list(re.finditer(PR,text[max(0,m.start()-40):m.start()]))
        if bf: cands.append(bf[-1])
        af=re.search(PR,text[m.end():m.end()+40].split('«')[0])
        if af and af.start()<=25: cands.append(af)   # تبدأ في أول ٢٥ حرفًا بعد الاقتباس، ولا يُقطع مداها
        cited=int(cands[0].group(1).translate(D)) if cands else None
        ok_pages=set().union(*[rng(c) for c in cands]) if cands else set()
        if not found:
            vp=[pg for pg,qt in VER if qt==nq]
            if vp and (not cited or cited in vp): verified_used+=1; continue
            miss.append(('غير موجود',where,quote,cited))
        elif cited and not ok_pages.intersection(found): miss.append((f'في ص {found} لا ص {cited}',where,quote,cited))
print('اقتباسات مفحوصة:',total,' مشكلات:',len(miss),(' (منها %d مطابقة بالعين على الصورة)'%verified_used) if verified_used else '')
for m in miss: print(' -',m[0],'|',m[1],'|',m[2])
# --fuzzy: لكل اقتباس لم يُعثر عليه، أقرب مقطع في النص المرجعي ونسبة التشابه (للتمييز بين خطأ النقل وخطأ التعرف الضوئي)
if '--fuzzy' in sys.argv and miss:
    import difflib
    print('\nأقرب المقاطع:')
    for kind,where,quote,cited in miss:
        qw=norm(quote).split(); best=(0,None,'')
        for p,t in npages.items():
            tw=t.split(); n=len(qw)
            for i in range(0,max(1,len(tw)-n+1)):
                win=tw[i:i+n]; r=difflib.SequenceMatcher(None,qw,win).ratio()
                if r>best[0]: best=(r,p,' '.join(win))
        print(f' [{best[0]:.2f} ص{best[1]}] {where}\n    اقتباس: {norm(quote)}\n    مرجع:   {best[2]}')
