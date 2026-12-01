"""تصفية الوحدة في الكتاب: الوحدات المفضلة أولًا، وتصفية المحاور في الخرائط، والسابق/التالي داخل الوحدة، والروابط القديمة #unit-uN-…، والبنك والأعلام، والاختبار الشامل المصفّى."""
from playwright.sync_api import sync_playwright
import os
B = 'http://127.0.0.1:8080/'; NS = 'masar-tarbawi:v1:'
SHOT = os.environ.get('SHOT_DIR'); fails = []
def ok(c, m):
    print(('PASS ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
with sync_playwright() as p:
    br = p.chromium.launch(); pg = br.new_page(viewport={'width': 1280, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(B + '#library'); pg.evaluate("localStorage.setItem('%sfavs', JSON.stringify(['u5','u2']))" % NS)
    pg.goto(B + '#b/harthi/unit-all-maps'); pg.reload(); pg.wait_for_timeout(400)
    opts = pg.locator('#scopeSel option').all_inner_texts()
    ok(opts[0] == 'كل الوحدات' and opts[1].startswith('★ الوحدة الثانية') and opts[2].startswith('★ الوحدة الخامسة'), 'pinned units first: %s' % opts[:3])
    ok(pg.locator('#mapUnit').count() == 0, 'no separate map unit filter')
    ok(pg.locator('.topic-pick option').count() == 32, 'all topics by default')
    pg.select_option('#scopeSel', 'u5'); pg.wait_for_timeout(400)
    ok('unit-u5-maps' in pg.url and pg.locator('#scopeSel').input_value() == 'u5', 'selecting unit keeps tab and moves to its url')
    ok(pg.locator('.topic-pick option').count() == 5, 'unit 5 gives 5 topics')
    ok(pg.locator('.topic-pick option:checked').inner_text().startswith('١.'), 'first topic selected')
    pg.click('.nav-row button:has-text("المحور التالي")'); pg.wait_for_timeout(300)
    ok(pg.locator('.topic-pick option:checked').inner_text().startswith('٢.'), 'next inside unit')
    for _ in range(3): pg.click('.nav-row button:has-text("المحور التالي")'); pg.wait_for_timeout(120)
    ok(pg.locator('.nav-row button:has-text("المحور التالي")').is_disabled(), 'next stops at unit end')
    pg.reload(); pg.wait_for_timeout(300)
    ok(pg.locator('#scopeSel').input_value() == 'u5', 'scope kept on reload (it is in the url)')
    pg.goto(B + '#b/harthi/unit-all-maps'); pg.wait_for_timeout(300)
    ok(pg.locator('#scopeSel').input_value() == 'all' and pg.locator('.topic-pick option').count() == 32, 'all-scope url shows everything')
    pg.goto(B + '#b/harthi/unit-u5-maps'); pg.wait_for_timeout(300)
    # الروابط القديمة
    pg.goto(B + '#unit-u3-practice'); pg.wait_for_timeout(400)
    ok('unit-u3-practice' in pg.url and pg.locator('#scopeSel').input_value() == 'u3', 'unit link carries its scope: ' + pg.url)
    ok(pg.locator('#nav button.active').inner_text().strip() == 'التدريب الموضوعي', 'legacy link keeps the tab')
    # التدريب مصفّى
    pg.click('button:has-text("تدرّب بحرية")'); pg.wait_for_timeout(300)
    n3 = pg.evaluate("MASAR.units.find(u=>u.id==='u3').topics.length")
    ok(pg.locator('.topic-pick option').count() == n3 + 1, 'practice topic options are unit 3 topics only (+ «كل المحاور»)')
    # الأعلام والبنك يتبعان الوحدة
    pg.goto(B + '#b/harthi/bank'); pg.wait_for_timeout(300)
    ok(pg.locator('#scopeSel').input_value() == 'all', 'unit pages do not change the bank filter')
    pg.select_option('#scopeSel', 'u3'); pg.wait_for_timeout(300)
    n3q = pg.evaluate("MASAR.questions.filter(q=>q.unit==='u3').length")
    ok(pg.locator('select[aria-label="الوحدة"]').count() == 0 and ('%s' % ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'][n3q]) in pg.locator('p.small[aria-live]').first.inner_text(), 'bank filtered to unit 3 via the shared bar')
    ok(pg.evaluate("document.activeElement.id") == 'scopeSel', 'focus stays on the scope bar after choosing')
    pg.goto(B + '#b/harthi/unit-u6-maps'); pg.go_back(); pg.wait_for_timeout(300)
    ok(pg.locator('#scopeSel').input_value() == 'u3', 'visiting a unit page and coming back keeps the bank filter')
    pg.goto(B + '#b/harthi/figures'); pg.wait_for_timeout(300)
    ok(pg.locator('#scopeSel').count() == 1 and pg.locator('#figBody tr').count() == 1, 'figures scoped to unit 3 (one figure)')
    pg.select_option('#scopeSel', 'all'); pg.wait_for_timeout(300)
    ok(pg.locator('#figBody tr').count() == 20, 'figures back to all (20)')
    # اختبار الوحدة المصفّى
    pg.goto(B + '#b/harthi/unit-all-exam'); pg.wait_for_timeout(300)
    pg.select_option('#scopeSel', 'u1'); pg.wait_for_timeout(300)
    ok('الاختبار الشامل' in pg.inner_text('main') and pg.locator('fieldset.chips').count() == 0, 'unit exam is the filtered mock, no unit chooser')
    ok('١٢ سؤالًا في ١٢ دقيقة' in pg.inner_text('main'), 'unit 1 exam has all 12 questions, no minimum')
    pg.click('button:has-text("ابدأ الاختبار")'); pg.wait_for_timeout(300)
    ok(pg.locator('#timer').count() == 1, 'exam runner opened (timer)')
    ok(pg.evaluate("JSON.parse(localStorage.getItem('%sexam:u1')).units" % NS) == ['u1'] and pg.evaluate("localStorage.getItem('%sexam:all')" % NS) is None, 'unit exam stored under its own key, not the course exam')
    pg.goto(B + '#b/harthi/mock'); pg.wait_for_timeout(300)
    ok(pg.locator('#scopeSel').count() == 1, 'mock page has the shared scope bar')
    ok(pg.locator('#scopeSel').input_value() == 'all' and pg.locator('fieldset.chips').count() == 1 and pg.locator('#timer').count() == 0, 'book-level mock keeps its own choice and is not hijacked by the running unit exam')
    # كل الوحدات: الاختبار الشامل بالاختيار القديم
    pg.select_option('#scopeSel', 'all'); pg.wait_for_timeout(300)
    ok(pg.locator('fieldset.chips').count() == 1, 'all-units exam keeps unit chooser')
    if SHOT: pg.goto(B + '#b/harthi/unit-all-maps'); pg.wait_for_timeout(300); pg.select_option('#scopeSel', 'u5'); pg.wait_for_timeout(300); pg.screenshot(path=SHOT + '/scope_maps.png')
    ok(not errs, 'no page errors: %s' % errs)
    print('ERR', errs); print('FAILS', len(fails))
