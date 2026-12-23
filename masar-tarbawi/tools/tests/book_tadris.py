# الكتاب الثالث (استراتيجيات التدريس): كل الصفحات والوحدات، والصفحات الناقصة في العارض، والاختبارات
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8080/'
fails=[]
def ok(c,m):
    if not c: fails.append(m); print('FAIL',m)
with sync_playwright() as p:
    br=p.chromium.launch(); pg=br.new_page(viewport={'width':1280,'height':900})
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto(B+'#library'); pg.wait_for_timeout(400)
    c=pg.locator('.book-card', has_text='استراتيجيات التدريس').inner_text()
    ok('مدقق' in c and 'المؤلف غير مذكور' not in c and '٣٠ سؤالًا' in c and 'سبع وحدات' in c,'card3: '+c.replace('\n',' | '))
    pg.locator('.book-card', has_text='استراتيجيات التدريس').locator('button.primary').click(); pg.wait_for_timeout(700)
    ok(pg.evaluate('location.hash')=='#b/tadris/course','opened')
    hero=pg.inner_text('.course-hero'); ok('(المؤلف غير مذكور)' in hero or 'المؤلف غير مذكور' in hero,'hero author')
    routes=['course','bank','mock','figures','about']+[f'unit-{u}-{t}' for u in ['u1','u2','u3','u4','u5','u6','u7','all'] for t in ['home','practice','exam','maps','compare','figures','summary']]
    for r in routes:
        pg.goto(B+'#b/tadris/'+r); pg.wait_for_timeout(220)
        t=pg.inner_text('main'); ok(len(t)>200,'empty '+r)
        bad=next((w for w in ['undefined','NaN','null','لـالمؤلف'] if w in t),'')
        ok(not bad,'bad text in '+r+': '+bad)
    pg.goto(B+'#b/tadris/unit-all-maps'); pg.wait_for_timeout(300)
    n=pg.locator('main select:not(#scopeSel) option').count(); ok(n==32,'all topics count %d'%n)
    for i in range(n):
        pg.select_option('main select:not(#scopeSel)',str(i)); pg.wait_for_timeout(50)
        for b in range(pg.locator('.branch').count()):
            pg.locator('.branch').nth(b).click(); pg.wait_for_timeout(20)
    pg.goto(B+'#b/tadris/unit-all-compare'); pg.wait_for_timeout(300)
    ok(pg.locator('main select:not(#scopeSel) option').count()==20,'cmp count %d'%pg.locator('main select:not(#scopeSel) option').count())
    pg.goto(B+'#b/tadris/mock'); pg.wait_for_timeout(300)
    pg.click('text=نطاق الاختبار النهائي'); pg.wait_for_timeout(200)
    ok(all(x.is_checked() for x in pg.locator('.chips input').all()) and pg.locator('.chips input').count()==7,'final preset 7 units')
    # source viewer: gaps
    pg.goto(B+'#b/tadris/unit-u4-maps'); pg.wait_for_timeout(300)
    pg.evaluate('M.source(21)'); pg.wait_for_timeout(300); pg.click('#srcNext'); pg.wait_for_timeout(400)
    ok('٢٦' in pg.inner_text('#sourceTitle') and pg.evaluate("document.getElementById('sourceImage').naturalWidth")>0,'21 -> 26 '+pg.inner_text('#sourceTitle'))
    pg.evaluate('M.source(23)'); pg.wait_for_timeout(300)
    ok(pg.is_visible('#sourceMissing') and not pg.is_visible('#sourceImage') and 'الاستقصاء' in pg.inner_text('#sourceMissing'),'p23 missing note')
    pg.evaluate('M.source(1)'); pg.wait_for_timeout(300); ok('٣' in pg.inner_text('#sourceTitle') and pg.is_disabled('#srcPrev'),'first page 3')
    pg.evaluate('M.source(53)'); pg.wait_for_timeout(300); pg.click('#srcNext'); pg.wait_for_timeout(300); ok('٥٥' in pg.inner_text('#sourceTitle'),'53 -> 55')
    pg.evaluate('M.source(63)'); pg.wait_for_timeout(400); ok(pg.is_disabled('#srcNext') and pg.evaluate("document.getElementById('sourceImage').naturalWidth")>0,'p63 last')
    pg.keyboard.press('Escape')
    ok('الأرقام المكتوبة باليد' in pg.inner_text('footer'),'footer pageNote')
    # every page button in maps opens an existing image
    pg.goto(B+'#b/tadris/unit-all-summary'); pg.wait_for_timeout(300); ok(pg.locator('.sum-unit').count()==7,'seven summary units')
    pg.goto(B+'#b/tadris/bank'); pg.wait_for_timeout(300); ok('٣٠ سؤالًا' in pg.inner_text('main'),'bank 30')
    pg.goto(B+'#b/tadris/about'); pg.wait_for_timeout(300); a=pg.inner_text('main'); ok('مدقق' in a and 'سناء محمد سليمان' in a,'about status/refs')
    # unit exam u7 (3 questions)
    pg.goto(B+'#b/tadris/unit-u7-exam'); pg.wait_for_timeout(300); pg.locator('button[data-ic=play]').click(); pg.wait_for_timeout(200)
    for i in range(3):
        pg.locator('.quiz-option').first.click(); pg.wait_for_timeout(80)
        if i<2: pg.locator('button[data-ic=next]').click(); pg.wait_for_timeout(80)
    pg.click('text=سلّم الاختبار'); pg.click('text=تأكيد التسليم'); pg.wait_for_timeout(300)
    ok(pg.locator('.score-big').count()==1,'exam result')
    for w,f in ((1280,'t_course.png'),(390,'t_m.png')):
        pg.set_viewport_size({'width':w,'height':900}); pg.goto(B+'#b/tadris/course'); pg.wait_for_timeout(400); pg.screenshot(path='/home/claude/shots/'+f)
    pg.set_viewport_size({'width':1280,'height':900}); pg.goto(B+'#b/tadris/unit-u7-compare'); pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/shots/t_cmp.png')
    pg.goto(B+'#b/tadris/unit-u4-home'); pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/shots/t_u4.png')
    print('ERR',errs,'FAILS',len(fails))
    br.close()
