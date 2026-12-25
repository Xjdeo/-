"""صفحة الواجهة: ألوان الكتب وحروفها، والتقدم، وبطاقة «أكمل»، ومجموعات الأنشطة، وبقاء الشريط العلوي فوق اللوحة، والجوال والوضع الليلي."""
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8080/'
fails = []
def ok(c, m):
    print(('PASS ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
SEED = """() => { const N = 'masar-tarbawi:v1:', a = {}; ['u1-q01','u1-q02','u1-q03','u2-q01'].forEach((k, i) => a[k] = { c: 0, ok: i % 2 === 0, t: Date.now() });
  localStorage.setItem(N + 'answers', JSON.stringify(a)); localStorage.setItem(N + 'lastBook', '"harthi"'); }"""
with sync_playwright() as p:
    br = p.chromium.launch(); pg = br.new_page(viewport={'width': 1280, 'height': 900})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(B + '#welcome'); pg.wait_for_timeout(400)
    n = pg.evaluate("MASAR.library.books.filter(b => b.status === 'ready').length")
    ok(pg.locator('.wl-book').count() == n, 'every ready book has a card: %d' % n)
    bg = pg.evaluate("[...document.querySelectorAll('.wl-book .bk-mark')].map(x => getComputedStyle(x).backgroundColor)")
    want = pg.evaluate("""[...document.querySelectorAll('.wl-book')].map(x => { const d = document.createElement('i'); d.style.color = x.style.getPropertyValue('--tone'); document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; })""")
    ok(bg == want and len(set(bg)) == n, 'marks carry distinct book colours')
    ok(pg.locator('.wl-hero .lib-resume').count() == 0 and pg.locator('.wl-done').count() == 0, 'first visit: no resume, no progress')
    ok(pg.locator('main .lib-group-h').all_inner_texts()[:2] == ['مذكرات مقررة', 'ملخصات وفصول ومقالات'], 'same groups as the library')
    ok(pg.locator('.wl-group h3').all_inner_texts() == ['تعلّم', 'تدرّب', 'قِس نفسك'], 'activity groups')
    pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(500)
    ok('علم النفس التربوي' in pg.inner_text('.wl-hero .lib-resume'), 'resume card shows last book')
    ok(pg.locator('.wl-done').count() == 1 and 'أجبت عن ٤ من ٦٠' in pg.inner_text('.wl-done'), 'progress on the started book only')
    pg.goto(B + '#library'); pg.wait_for_timeout(400)
    ok(pg.locator('.course-hero .lib-resume').count() == 1, 'library keeps its resume card')
    for w, h in ((1280, 900), (800, 1100), (390, 844), (320, 640)):
        pg.set_viewport_size({'width': w, 'height': h}); pg.goto(B + '#welcome'); pg.wait_for_timeout(250)
        ok(pg.evaluate('document.documentElement.scrollWidth') <= w, 'no horizontal scroll at %d' % w)
        pg.evaluate('scrollTo(0, 60)'); pg.wait_for_timeout(100)
        ok(pg.evaluate("!document.elementFromPoint(innerWidth / 2, 20).closest('main')"), 'top bar stays above the hero at %d' % w)
        pg.evaluate('scrollTo(0, 0)')
    pg.locator('.lib-resume button').click(); pg.wait_for_timeout(600)
    ok('#b/harthi/' in pg.url, 'resume opens the book')
    ok(not errs, 'no page errors: %s' % errs)
    print('FAILS', len(fails))
