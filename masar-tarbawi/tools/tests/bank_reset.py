"""يحاكي طالبًا بإجابات محفوظة على بنك قديم، ثم يتحقق من مسحها وظهور رسالة «حُدّث بنك الأسئلة».
عدّل أرقام BANK_VERSION القديمة في الحلقة قبل تشغيله على كتب أخرى. الاستعمال: python3 tools/run_routed.py . tools/tests/bank_reset.py"""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page()
    for bid, old in (('taqniyat', 4), ('tadris', 2), ('harthi', 7)):
        pg.goto(f'http://127.0.0.1:8080/#b/{bid}/home'); pg.wait_for_timeout(1200)
        keys = pg.evaluate("Object.keys(localStorage)")
        qk = [k for k in keys if k == f'masar-tarbawi:v1:b:{bid}:qver'] or ([ 'masar-tarbawi:v1:qver'] if bid == 'harthi' else [])
        assert qk, (bid, keys)
        ns = qk[0][:-len('qver')]
        newv = pg.evaluate(f"localStorage.getItem('{qk[0]}')")
        pg.evaluate(f"localStorage.setItem('{qk[0]}', '{old}'); localStorage.setItem('{ns}answers', JSON.stringify({{'x':1}}))")
        pg.reload(); pg.wait_for_timeout(1500)
        banner = pg.locator('text=حُدّث بنك الأسئلة').count()
        ans = pg.evaluate(f"localStorage.getItem('{ns}answers')")
        ver = pg.evaluate(f"localStorage.getItem('{qk[0]}')")
        print(bid, 'new qver', newv, '-> after', ver, 'banner', banner, 'answers', ans)
        print('PASS' if banner and (ans in (None, '{}')) else 'FAIL ', bid)
    b.close()
