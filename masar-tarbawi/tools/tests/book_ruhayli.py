"""مذكرة الرحيلي: البطاقة والمسارات والبنك والتمارين والخلاصة، على الحاسوب والجوال."""
import re
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8080/'
fails = []
def ok(c, m):
    if not c: fails.append(m); print('FAIL ' + m)
DOT = re.compile(r'·\s*[٠-٩0-9]')   # النقطة الوسطى قبل رقم تُقرأ صفرًا
ACTS = ('maps', 'compare', 'practice', 'exam', 'order', 'match', 'summary')
with sync_playwright() as p:
    br = p.chromium.launch(); pg = br.new_page(viewport={'width': 1280, 'height': 900})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(B + '#library'); pg.wait_for_timeout(500)
    card = pg.locator('.book-card', has_text='الرحيلي')
    ok(card.count() == 1, 'library card count %d' % card.count())
    if card.count():
        t = card.inner_text(); ok('٥٠ سؤالًا' in t and 'مدقق' in t, 'library card: ' + t[:200])
    pg.goto(B + '#b/ruhayli/course'); pg.wait_for_function("window.MASAR && Array.isArray(MASAR.exercises) && (MASAR.questions||[]).length", timeout=15000)
    cu = dict(pg.evaluate("Object.entries(MASAR.questions.reduce((a,q)=>{a[q.unit]=(a[q.unit]||0)+1;return a},{}))"))
    ok(cu == {'u1': 4, 'u2': 11, 'u3': 9, 'u4': 3, 'u5': 4, 'u6': 4, 'u7': 6, 'u8': 9}, 'per-unit %s' % cu)
    ok(pg.evaluate("MASAR.bankVersion") == 1, 'bank version 1')
    ok(pg.evaluate("MASAR.questions.every(q=>q.options.length===4&&new Set(q.options).size===4)"), '4 distinct options')
    # المحور ١/٢ (النفس في القرآن) بلا سؤال بقرار صاحب المشروع
    miss = pg.evaluate("MASAR.units.flatMap(u=>u.topics.map((t,i)=>[u.id,i]).filter(([a,i])=>!MASAR.questions.some(q=>q.unit===a&&q.topic===i)).map(x=>x.join('/')))")
    ok(miss == ['u1/2'], 'topics without a question: %s' % miss)
    ok(pg.evaluate("[MASAR.exercises.length, MASAR.exercises.filter(e=>e.type==='order').length]") == [23, 2], 'exercise counts')
    for w, h in ((1280, 900), (390, 844)):
        pg.set_viewport_size({'width': w, 'height': h})
        for r in ['course', 'about', 'unit-all-figures'] + ['unit-%s-%s' % (u, a) for u in ('u2', 'u7', 'u8', 'all') for a in ACTS]:
            pg.goto(B + '#b/ruhayli/' + r); pg.wait_for_timeout(250)
            t = pg.inner_text('main')
            ok(len(t) > 120, '%s renders at %d' % (r, w)); ok(not DOT.search(t), 'dot before digit in ' + r)
            ok(pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'), 'no page scroll %s at %d' % (r, w))
    pg.goto(B + '#b/ruhayli/unit-u7-practice'); pg.wait_for_timeout(400)
    ok(pg.locator('.rdot').count() == 6 and pg.locator('.quiz-option').count() == 4, 'u7 practice round of 6')
    pg.locator('.quiz-option').nth(0).click(); pg.click('#checkBtn'); pg.wait_for_timeout(200)
    ok('ص ' in pg.inner_text('.quiz-feedback'), 'feedback cites a page')
    pg.goto(B + '#b/ruhayli/unit-all-summary'); pg.wait_for_timeout(400)
    ok(pg.locator('.sum-unit').count() == 8, '8 summary units %d' % pg.locator('.sum-unit').count())
    pg.goto(B + '#b/ruhayli/about'); pg.wait_for_timeout(300)
    t = pg.inner_text('main'); ok('مدقق' in t and '٥٠ سؤالًا' in t, 'about status and size'); ok('معتمد' not in t or 'بانتظار' in t, 'not shown as approved')
    print('ERR', errs, 'FAILS', len(fails)); br.close()
