# الهوية: علامة الكتاب، واللوحة المختصرة، وزر «أكمل»، والشريط المختصر على الشاشة الضيقة، وعزل تقدم الكتب
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8080/'
fails=[]
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':900}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    go=lambda h:(pg.goto(B+'#'+h),pg.wait_for_timeout(400))
    go('library'); n=pg.locator('.book-card').count()
    marks=pg.locator('.books .bk-mark').all_inner_texts(); ok(n==len(marks)==len(set(marks)),'one distinct mark per book')
    ok(pg.evaluate("new Set([...document.querySelectorAll('.books .bk-mark')].map(e=>getComputedStyle(e).backgroundColor)).size")==n,'one distinct tone per book')
    ok(pg.locator('.lib-resume').count()==0,'no resume before first visit')
    go('b/ruhayli/unit-u2-practice'); pg.locator('.quiz-option').first.click(); pg.click('#checkBtn'); pg.wait_for_timeout(200)
    go('b/ruhayli/unit-u3-summary'); go('library')
    ok('أجبت عن ١ من ٥٠' in pg.inner_text('.lib-resume'),'resume shows progress')
    ok('لم تبدأ بعد' in pg.locator('.book-card').first.inner_text(),'progress isolated between books')
    pg.click('.lib-resume .primary'); pg.wait_for_timeout(400); ok(pg.evaluate('location.hash')=='#b/ruhayli/unit-u3-summary','resume opens last place')
    ok(pg.locator('main .scopebar').count()==1,'wide: unit bar in main')
    pg.set_viewport_size({'width':390,'height':844}); pg.wait_for_timeout(300)
    ok(pg.locator('aside .scopebar').count()==1 and pg.locator('.scopebar').count()==1,'narrow: unit bar in strip')
    ok(pg.locator('main h1').bounding_box()['y']<260,'narrow: title near top')
    pg.select_option('#scopeSel','u4'); pg.wait_for_timeout(400); ok('u4' in pg.evaluate('location.hash') and pg.input_value('#scopeSel')=='u4','narrow: unit change')
    pg.click('.pin-btn'); pg.wait_for_timeout(200); ok(pg.locator('.pin-btn').get_attribute('aria-pressed')=='true','narrow: pin')
    pg.click('.acts-toggle'); pg.wait_for_timeout(200); ok(pg.locator('#navGroups').is_visible(),'narrow: activities open')
    pg.locator('#navGroups button',has_text='المقارنات').click(); pg.wait_for_timeout(400); ok('compare' in pg.evaluate('location.hash'),'narrow: activity change')
    go('b/ruhayli/bank'); ok(pg.locator('#scopeSel').count()==1,'bank: single unit select')
    go('b/nosuch/course'); ok('اختر الكتاب' in pg.inner_text('main h1'),'unknown book -> library')
    ok(not errs,'no page errors '+str(errs[:2])); b.close()
print('FAILS',len(fails))
