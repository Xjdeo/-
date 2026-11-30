"""تنظيم الأنشطة: مجموعات الشريط الجانبي، وخريطة أنشطة الوحدة، والقائمة المطوية على الجوال، و«مراجعة اليوم» في الشريطين."""
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8080/'; NS = 'masar-tarbawi:v1:'
import os
SHOT = os.environ.get('SHOT_DIR')
fails = []
def ok(c, m):
    print(('PASS ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
SEED = "localStorage.setItem('%sanswers', JSON.stringify({'u1-q01':{c:0,ok:false,t:1},'u1-q02':{c:1,ok:true,t:1},'u2-q01':{c:0,ok:false,t:1}})); localStorage.setItem('%ssrs', JSON.stringify({'u1-q01':{box:1,due:0},'u1-q02':{box:2,due:0},'u2-q01':{box:1,due:0}}));" % (NS, NS)
with sync_playwright() as p:
    br = p.chromium.launch(); errs = []
    pg = br.new_page(viewport={'width': 1280, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(B + '#library'); pg.wait_for_timeout(300)
    ok(pg.locator('#dueTop').is_hidden(), 'no due button outside a book')
    pg.goto(B + '#b/harthi/unit-u1-maps'); pg.wait_for_timeout(400)
    ok(pg.locator('#dueTop').is_hidden(), 'no due button when nothing is due')
    labels = pg.locator('#nav .navgroup-l').all_inner_texts()
    ok(labels == ['تعلّم', 'تدرّب', 'قِس نفسك'], 'three groups in order: %s' % labels)
    groups = [g.locator('button').all_inner_texts() for g in pg.locator('#nav .navgroup').all()]
    ok([t.strip() for t in groups[0]] == ['خرائط المفاهيم', 'المقارنات', 'الأعلام والنظريات', 'خلاصة الوحدة'], 'learn group items')
    ok([t.strip() for t in groups[1]] == ['التدريب الموضوعي', 'تمارين الترتيب', 'تمارين التوصيل'], 'practice group items')
    ok([t.strip() for t in groups[2]] == ['الاختبار الشامل'], 'test group item')
    ok(pg.locator('#nav .navgroups > button').first.inner_text().strip() == 'نظرة على الوحدة', 'home above groups')
    ok(pg.locator('#nav button.active').inner_text().strip() == 'خرائط المفاهيم', 'active marks current tab')
    ok(pg.locator('.acts-toggle').is_hidden(), 'toggle hidden on desktop')
    # وحدة بلا أعلام: يختفي البند فقط
    pg.goto(B + '#b/harthi/unit-u2-home'); pg.wait_for_timeout(300)
    ok('الأعلام والنظريات' not in pg.inner_text('#nav'), 'figures hidden for unit without figures')
    ok(pg.locator('.am-group').count() == 3 and pg.locator('.am-item').count() == 7, 'activity map: 3 groups, 7 items (no figures)')
    # كتاب بلا تمارين: مجموعة «تدرّب» فيها التدريب وحده
    pg.goto(B + '#library'); pg.wait_for_timeout(300); pg.evaluate("MASAR.library.books.find(b => b.id === 'zahrani').exercises = false")   # محاكاة كتاب بلا تمارين
    pg.evaluate("location.hash = '#b/zahrani/unit-u1-home'"); pg.wait_for_timeout(600)
    ok([t.strip() for t in pg.locator('#nav .navgroup').nth(1).locator('button').all_inner_texts()] == ['التدريب الموضوعي'], 'zahrani practice group has practice only')
    # المقرر كاملًا
    pg.goto(B + '#b/harthi/unit-all-home'); pg.wait_for_timeout(300)
    t = pg.inner_text('#nav'); ok('خلاصة المقرر' in t and 'الاختبار الشامل' in t, 'all-scope labels')
    ok('أنشطة المقرر' in pg.inner_text('.actmap'), 'all-scope activity map title')
    # مراجعة اليوم
    pg.evaluate(SEED); pg.goto(B + '#b/harthi/course'); pg.reload(); pg.wait_for_timeout(400)
    ok(pg.locator('#dueTop').is_visible() and pg.inner_text('#dueTop .due-n') == '٣', 'due button visible with count 3')
    pg.goto(B + '#b/harthi/unit-u1-home'); pg.wait_for_timeout(300)
    ok('مراجعة اليوم في الوحدة (٢)' in pg.inner_text('.actmap'), 'unit map due count 2 (labelled as unit-only)')
    if SHOT: pg.screenshot(path=SHOT + '/nav_desktop.png', full_page=True)
    pg.click('#dueTop'); pg.wait_for_timeout(400)
    ok('unit-all-practice' in pg.url, 'due button opens review session: ' + pg.url)
    # الجوال
    m = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True).new_page(); m.on('pageerror', lambda e: errs.append(str(e)))
    m.goto(B + '#library'); m.wait_for_timeout(400)
    ok(m.locator('.tabbar button:has-text("الكتب")').is_visible() and m.locator('#dueTab').is_hidden(), 'library: tabbar shows books, not review')
    m.goto(B + '#b/harthi/unit-u1-home'); m.wait_for_timeout(400)
    ok(m.locator('.tabbar button:has-text("الكتب")').is_hidden() and m.locator('#dueTab').is_visible(), 'in book: review replaces books')
    ok(m.locator('#dueTop').is_hidden(), 'no due button in mobile header')
    ok(m.locator('.tabbar button:has-text("بنك الأسئلة")').count() == 1, 'tabbar label unified: بنك الأسئلة')
    ok(m.locator('.navgroups').is_hidden() and m.locator('.acts-toggle').is_visible(), 'mobile: groups collapsed behind toggle')
    ok('نظرة على' in m.inner_text('.acts-toggle'), 'toggle shows current activity')
    if SHOT: m.screenshot(path=SHOT + '/nav_phone_closed.png')
    m.locator('.acts-toggle').tap(); m.wait_for_timeout(200)
    ok(m.locator('.navgroups').is_visible() and m.get_attribute('.acts-toggle', 'aria-expanded') == 'true', 'toggle opens groups')
    ok(m.evaluate('document.documentElement.scrollWidth') <= 391, 'no horizontal scroll on phone')
    if SHOT: m.screenshot(path=SHOT + '/nav_phone_open.png')
    m.locator('.navgroups button:has-text("تمارين التوصيل")').tap(); m.wait_for_timeout(400)
    ok('unit-u1-match' in m.url and m.locator('.navgroups').is_hidden(), 'navigating closes the menu')
    ok('تمارين التوصيل' in m.inner_text('.acts-toggle'), 'toggle shows new activity')
    m.evaluate(SEED); m.goto(B + '#b/harthi/course'); m.reload(); m.wait_for_timeout(400)
    ok(m.inner_text('#dueTab .due-n') == '٣', 'tabbar badge shows 3')
    if SHOT: m.screenshot(path=SHOT + '/nav_phone_course.png')
    m.locator('#dueTab').tap(); m.wait_for_timeout(400)
    ok('unit-all-practice' in m.url, 'tabbar review opens session')
    # لا شيء مستحق: الزر يفتح صفحة المقرر كاملًا
    m.evaluate("localStorage.removeItem('%ssrs'); localStorage.removeItem('%sanswers')" % (NS, NS)); m.goto(B + '#b/harthi/course'); m.reload(); m.wait_for_timeout(400)
    ok(m.inner_text('#dueTab .due-n') == '', 'no badge when nothing due')
    m.locator('#dueTab').tap(); m.wait_for_timeout(400)
    ok('unit-all-home' in m.url, 'review with nothing due opens course-wide home')
    ok(not errs, 'no page errors: %s' % errs)
    print('ERR', errs); print('FAILS', len(fails))
