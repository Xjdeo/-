"""يبحث في صفحات الموقع المعروضة عن النقطة الوسطى «·» قبل رقم (تُقرأ صفرًا). تُستبدل بالفاصلة العربية «،».
الاستعمال: python3 tools/run_routed.py . tools/dotscan.py"""
import re
from playwright.sync_api import sync_playwright
pat=re.compile(r'.{0,25}·\s*[٠-٩0-9].{0,15}')
found={}
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':900})
    routes=['#library','#welcome']
    for bid in ['madkhal','harthi']:
        routes += [f'#b/{bid}/'+r for r in ['course','bank','mock','figures','about']+[f'unit-{u}-{t}' for u in ['u1','all'] for t in ['home','practice','exam','maps','compare','figures','summary','order','match']]]
    for r in routes:
        pg.goto('http://127.0.0.1:8080/'+r); pg.wait_for_timeout(250)
        for m in pat.findall(pg.inner_text('body')):
            found.setdefault(m.strip(),r)
    for k,v in found.items(): print(v,'|',k)
    b.close()
