"""تمارين الكتب السبعة: كل تمرين يُعرض ويُحل بالترتيب الصحيح أو الأزواج الصحيحة فيعطي العلامة الكاملة، دون أخطاء في الصفحة."""
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8080/'
BOOKS = ['harthi', 'zahrani', 'tadris', 'qiyada', 'taqniyat', 'manahij', 'madkhal', 'usul', 'muqaddima', 'qiyas', 'irshad', 'ruhayli']
fails = []
def ok(c, m):
    if not c: fails.append(m); print('FAIL ' + m)
with sync_playwright() as p:
    br = p.chromium.launch(); pg = br.new_page(viewport={'width': 1280, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    total = 0
    for b in BOOKS:
        pg.goto(B + '#b/%s/course' % b); pg.wait_for_timeout(500)
        pg.wait_for_function("window.MASAR && Array.isArray(MASAR.exercises)", timeout=15000)   # الكتاب الكبير قد لا يكتمل تحميله في نصف ثانية
        E = pg.evaluate("MASAR.exercises")
        ok(len(E) > 0, b + ' has exercises')
        for x in E:
            pg.evaluate("location.hash = '#b/%s/unit-%s-%s'" % (b, x['unit'], 'order' if x['type'] == 'order' else 'match')); pg.wait_for_timeout(120)
            opts = pg.locator('#drsel option').all_inner_texts()
            idx = next((i for i, o in enumerate(opts) if x['title'] in o), None)
            if idx is None: ok(False, '%s %s not listed' % (b, x['id'])); continue
            pg.select_option('#drsel', str(idx)); pg.wait_for_timeout(120)
            if x['type'] == 'order':
                want = x['items']
                for target, name in enumerate(want):
                    for _ in range(len(want)):
                        cur = pg.locator('.ordrow .ordtext').all_inner_texts()
                        i = cur.index(name)
                        if i <= target: break
                        pg.click('[data-mv="%d:-1"]' % i); pg.wait_for_timeout(15)
            else:
                for i, pr in enumerate(x['pairs']):
                    s = pg.locator('#m-%s-%d' % (x['id'], i))
                    val = s.evaluate("(s, t) => [...s.options].find(o => o.textContent.replace(' (مستعمل)', '') === t).value", pr[1])
                    s.select_option(val); pg.wait_for_timeout(15)
            pg.click('main button:has-text("تحقق")'); pg.wait_for_timeout(120)
            fb = pg.inner_text('#drfb')
            ok('كل العناصر في موضعها الصحيح' in fb, '%s %s full marks (%s)' % (b, x['id'], fb.split('\n')[0]))
            total += 1
    ok(not errs, 'no page errors: %s' % errs[:3])
    print('solved', total, 'exercises'); print('FAILS', len(fails))
