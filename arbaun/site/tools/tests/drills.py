"""تمارين الترتيب والتوصيل (كتاب الحارثي): التبويبات، والتحريك، والتصحيح، والحفظ، والعزل، ولوحة التقدم، والجوال."""
from playwright.sync_api import sync_playwright
import json, os
B = 'http://127.0.0.1:8080/'
NS = 'masar-tarbawi:v1:'
fails = []
def ok(c, m):
    print(('PASS ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
with sync_playwright() as p:
    br = p.chromium.launch(); pg = br.new_page(viewport={'width': 1280, 'height': 900})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(B + '#b/harthi/unit-u1-home'); pg.wait_for_timeout(400)
    nav = pg.inner_text('#nav')
    ok('تمارين الترتيب' in nav and 'تمارين التوصيل' in nav, 'tabs shown in sidebar')
    ok(pg.locator('.am-item:has-text("تمارين الترتيب")').inner_text().find('تمرين واحد') >= 0, 'unit home order card with count')
    ok(pg.locator('.am-item:has-text("تمارين التوصيل")').inner_text().find('٣ تمارين') >= 0, 'unit home match card with count')
    # الترتيب
    pg.goto(B + '#b/harthi/unit-u1-order'); pg.wait_for_timeout(300)
    ok(pg.inner_text('#drt') == 'أهداف علم النفس الأربعة', 'order title')
    rows = lambda: pg.locator('.ordrow .ordtext').all_inner_texts()
    start = rows(); ok(start != ['الوصف', 'الفهم والتفسير', 'التنبؤ', 'التحكم والضبط'] and sorted(start) == sorted(['الوصف', 'الفهم والتفسير', 'التنبؤ', 'التحكم والضبط']), 'shuffled, same items')
    ok(pg.locator('.ordrow').first.locator('button').first.is_disabled(), 'first up disabled')
    want = ['الوصف', 'الفهم والتفسير', 'التنبؤ', 'التحكم والضبط']
    for target, name in enumerate(want):  # رتّب بالنقل إلى الأعلى
        while rows().index(name) > target:
            i = rows().index(name); pg.click(f'[data-mv="{i}:-1"]'); pg.wait_for_timeout(30)
    ok(rows() == want, 'moved into correct order')
    ok('الآن في الموضع' in pg.inner_text('#drlive'), 'live region announces move')
    pg.click('main button:has-text("تحقق")'); pg.wait_for_timeout(200)
    ok('كل العناصر في موضعها الصحيح' in pg.inner_text('#drfb'), 'order all correct verdict')
    ok(pg.locator('.ordrow.is-right').count() == 4, '4 rows marked right')
    ok(pg.locator('#drfb .sourcebtn').count() == 2, 'two source buttons (p3,p4)')
    st = json.loads(pg.evaluate(f"localStorage.getItem('{NS}drills')"))
    ok(st.get('u1-o1', {}).get('best') == 4 and st['u1-o1']['total'] == 4, 'result saved in harthi namespace')
    pg.click('#drfb button:has-text("أعد التمرين")'); pg.wait_for_timeout(200)
    ok(pg.locator('#drfb').count() == 0 and pg.locator('.ordrow button').count() == 8, 'retry reshuffles and reopens')
    pg.click('main button:has-text("تحقق")'); pg.wait_for_timeout(200)
    fb = pg.inner_text('#drfb'); ok('الترتيب الصحيح كما في المذكرة' in fb, 'wrong order shows correct sequence')
    st = json.loads(pg.evaluate(f"localStorage.getItem('{NS}drills')"))
    ok(st['u1-o1']['best'] == 4 and st['u1-o1']['n'] == 2, 'best kept, attempts counted')
    # التوصيل
    pg.goto(B + '#b/harthi/unit-u1-match'); pg.wait_for_timeout(300)
    ok(pg.locator('main button:has-text("تحقق")').is_disabled(), 'check disabled before all picks')
    sels = pg.locator('.mrow select'); n = sels.count(); ok(n == 6, 'six rows in u1-m1')
    pairs = {'البنيوية': 'فونت', 'الوظيفية': 'وليام جيمس', 'السلوكية': 'جون واطسون', 'الجشطالتية': 'فيرت هايمر وكوفكا وكوهلر', 'التحليل النفسي': 'سيجموند فرويد', 'الإنسانية': 'ماسلو وروجرز'}
    for i in range(n):
        left = pg.locator('.mleft').nth(i).inner_text(); s = pg.locator('.mrow select').nth(i)
        val = s.locator('option', has_text=pairs[left]).first.get_attribute('value'); s.select_option(val); pg.wait_for_timeout(30)
    ok('(مستعمل)' in pg.locator('.mrow select').nth(0).inner_text(), 'used options flagged')
    # اجعل خطأً واحدًا: بدّل أول صفين
    a = pg.locator('.mrow select').nth(0).input_value(); b = pg.locator('.mrow select').nth(1).input_value()
    pg.locator('.mrow select').nth(0).select_option(b); pg.locator('.mrow select').nth(1).select_option(a); pg.wait_for_timeout(50)
    pg.click('main button:has-text("تحقق")'); pg.wait_for_timeout(200)
    ok('صحيح ٤ من ٦' in pg.inner_text('#drfb'), 'match partial score 4/6')
    ok(pg.locator('.mrow.is-wrong').count() == 2 and 'الصحيح:' in pg.locator('.mrow.is-wrong').first.inner_text(), 'wrong rows show answer')
    ok('لم تذكر المذكرة رائدًا' in pg.inner_text('#drfb'), 'exercise note shown')
    pg.click('#drfb button:has-text("التمرين التالي")'); pg.wait_for_timeout(200)
    ok(pg.inner_text('#drt') == 'الاتجاهات النفسية ومحور التفسير', 'next exercise')
    ok('آخر نتيجة ٤ من ٦' in pg.inner_text('#drsel'), 'selector shows last result')
    pg.select_option('#drsel', '2'); pg.wait_for_timeout(200)
    ok(pg.inner_text('#drt') == 'علماء المسلمين وإسهاماتهم', 'selector jumps')
    pg.reload(); pg.wait_for_timeout(400)
    ok(pg.inner_text('#drt') == 'علماء المسلمين وإسهاماتهم', 'selected exercise remembered after reload')
    # خريطة المحور
    pg.goto(B + '#b/harthi/unit-u5-order'); pg.wait_for_timeout(300)
    pg.click('main button:has-text("تحقق")'); pg.wait_for_timeout(150)
    pg.click('#drfb button:has-text("خريطة المحور")'); pg.wait_for_timeout(300)
    ok('unit-u5-maps' in pg.url and 'ماسلو' in pg.inner_text('main'), 'map link opens Maslow topic')
    # المقرر كاملًا
    pg.goto(B + '#b/harthi/unit-all-match'); pg.wait_for_timeout(300)
    ok(pg.locator('#drsel option').count() == 17 and 'الوحدة الأولى — ' in pg.locator('#drsel option').first.inner_text(), 'all-scope match list (17) with unit names')
    pg.goto(B + '#b/harthi/unit-all-order'); pg.wait_for_timeout(300)
    ok(pg.locator('#drsel option').count() == 9, 'all-scope order list (9)')
    # لوحة التقدم
    pg.goto(B + '#b/harthi/course'); pg.wait_for_timeout(300)
    d = pg.inner_text('.dash'); ok('تمارين الترتيب والتوصيل' in d and 'حللت ثلاثة' not in d and ('حللت ٣ تمارين من ٢٦' in d), 'dashboard drill line: ' + d.split('تمارين الترتيب والتوصيل')[-1][:80])
    # كتاب بلا تمارين: لا تبويبات، والرابط المباشر يعود إلى البداية
    # كل الكتب السبعة لها تمارين الآن؛ نحاكي كتابًا بلا تمارين بإطفاء علَمه قبل تحميله (تنقّل بالرابط دون إعادة تحميل)
    pg.goto(B + '#library'); pg.wait_for_timeout(300); pg.evaluate("MASAR.library.books.find(b => b.id === 'zahrani').exercises = false")
    pg.evaluate("location.hash = '#b/zahrani/unit-u1-home'"); pg.wait_for_timeout(600)
    ok('تمارين' not in pg.inner_text('#nav'), 'no drill tabs for book without exercises')
    pg.evaluate("location.hash = '#b/zahrani/unit-u1-order'"); pg.wait_for_timeout(300)
    ok(pg.locator('#drt').count() == 0, 'direct drill link falls back for zahrani')
    pg.evaluate("location.hash = '#b/zahrani/course'"); pg.wait_for_timeout(300)
    ok('تمارين الترتيب والتوصيل' not in pg.inner_text('.dash'), 'no drill line in zahrani dashboard')
    # مسح التقدم يمسح التمارين
    pg.goto(B + '#b/harthi/about'); pg.wait_for_timeout(300)
    btn = pg.locator('main button:has-text("مسح تقدمي")')
    btn.first.click(); pg.wait_for_timeout(150); pg.click('main button:has-text("نعم، امسح التقدم")'); pg.wait_for_timeout(300)
    ok(pg.evaluate(f"localStorage.getItem('{NS}drills')") is None, 'reset clears drills')
    pg.goto(B + '#b/harthi/unit-u1-order'); pg.wait_for_timeout(300)
    ok(pg.locator('#drfb').count() == 0, 'reset clears checked state in memory')
    # الجوال
    m = br.new_page(viewport={'width': 375, 'height': 760})
    m.on('pageerror', lambda e: errs.append(str(e)))
    m.goto(B + '#b/harthi/unit-u3-match'); m.wait_for_timeout(400)
    ok(m.evaluate('document.documentElement.scrollWidth') <= 376, 'no horizontal scroll on phone (match)')
    m.goto(B + '#b/harthi/unit-u2-order'); m.wait_for_timeout(400)
    ok(m.evaluate('document.documentElement.scrollWidth') <= 376, 'no horizontal scroll on phone (order)')
    if os.environ.get('SHOT_DIR'): m.screenshot(path=os.environ['SHOT_DIR'] + '/phone_order.png')
    pg.goto(B + '#b/harthi/unit-u1-match'); pg.wait_for_timeout(300)
    if os.environ.get('SHOT_DIR'): pg.screenshot(path=os.environ['SHOT_DIR'] + '/desk_match.png', full_page=True)
    ok(not errs, 'no page errors: %s' % errs)
    print('ERR', errs); print('FAILS', len(fails))
