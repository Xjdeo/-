from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8080/'
fails=[]
def ok(c,m):
    if not c: fails.append(m); print('FAIL',m)
U=['u%d'%i for i in range(1,6)]
with sync_playwright() as p:
    br=p.chromium.launch(); pg=br.new_page(viewport={'width':1280,'height':900})
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto(B+'#library'); pg.wait_for_timeout(400)
    card=pg.locator('.book-card', has_text='تقنيات').inner_text()
    ok('مدقق' in card and 'تقنيات' in card,'draft label taqniyat: '+card[:80])
    routes=['course','bank','mock','figures','about']+[f'unit-{u}-{t}' for u in U+['all'] for t in ['home','practice','exam','maps','compare','figures','summary']]
    for r in routes:
        pg.goto(B+'#b/taqniyat/'+r); pg.wait_for_timeout(200)
        t=pg.inner_text('main'); ok(len(t)>150,'empty '+r)
        ok('undefined' not in t and 'NaN' not in t and 'null' not in t,'bad text in '+r+': '+next((w for w in ['undefined','NaN','null'] if w in t),''))
    pg.goto(B+'#b/taqniyat/unit-all-maps'); pg.wait_for_timeout(300)
    n=pg.locator('main select:not(#scopeSel) option').count(); ok(n==33,'all topics count %d'%n)
    for i in range(n):
        pg.select_option('main select:not(#scopeSel)',str(i)); pg.wait_for_timeout(40)
        for b in range(pg.locator('.branch').count()):
            pg.locator('.branch').nth(b).click(); pg.wait_for_timeout(20)
    pg.goto(B+'#b/taqniyat/unit-all-compare'); pg.wait_for_timeout(300)
    c=pg.locator('main select:not(#scopeSel) option').count(); ok(c==17,'cmp count %d'%c)
    for i in range(c):
        pg.select_option('main select:not(#scopeSel)',index=i); pg.wait_for_timeout(30)
        ok(pg.locator('main table').count()>=1,'cmp %d has no table'%i)
    pg.goto(B+'#b/taqniyat/mock'); pg.wait_for_timeout(300)
    ok(pg.locator('.presets').count()==1,'one preset')
    pg.click('text=نطاق الاختبار النهائي'); pg.wait_for_timeout(200)
    ok(all(c.is_checked() for c in pg.locator('.chips input').all()) and pg.locator('.chips input').count()==5,'final preset covers 5 units')
    ok('٤٠ سؤالًا' in pg.inner_text('main'),'mock avail 40')
    pg.goto(B+'#b/harthi/mock'); pg.wait_for_timeout(400); ok(pg.locator('.presets').count()==0,'no presets in harthi')
    for pgno,disabled in ((41,'next'),(1,'prev')):
        pg.goto(B+'#b/taqniyat/unit-u5-maps'); pg.wait_for_timeout(300); pg.evaluate('M.source(%d)'%pgno); pg.wait_for_timeout(400)
        ok(pg.evaluate("document.getElementById('sourceImage').naturalWidth")>0,'p%d image'%pgno)
        ok(pg.locator('#srcNext' if disabled=='next' else '#srcPrev').is_disabled(),disabled+' disabled at %d'%pgno)
        pg.keyboard.press('Escape')
    # excluded pages still viewable
    for pgno in (13,33):
        pg.evaluate('M.source(%d)'%pgno); pg.wait_for_timeout(300); ok(pg.evaluate("document.getElementById('sourceImage').naturalWidth")>0,'p%d image'%pgno); pg.keyboard.press('Escape')
    pg.goto(B+'#b/taqniyat/unit-all-summary'); pg.wait_for_timeout(300); ok(pg.locator('.sum-unit').count()==5,'5 summary units %d'%pg.locator('.sum-unit').count())
    pg.goto(B+'#b/taqniyat/bank'); pg.wait_for_timeout(300); ok('٤٠ سؤالًا' in pg.inner_text('main'),'bank 40')
    pg.goto(B+'#b/taqniyat/about'); pg.wait_for_timeout(300)
    t=pg.inner_text('main'); ok('مدقق' in t,'about status'); ok('مراجع المذكرة' in t,'refs section'); ok('الجامعة الإسلامية' in t,'institution')
    ok(pg.locator('.issues li').count()>=10,'audit notes shown %d'%pg.locator('.issues li').count())
    pg.goto(B+'#b/taqniyat/unit-u2-exam'); pg.wait_for_timeout(300); pg.locator('button[data-ic=play]').click(); pg.wait_for_timeout(200)
    for i in range(5):
        pg.locator('.quiz-option').first.click(); pg.wait_for_timeout(80)
        if i<4: pg.locator('button[data-ic=next]').click(); pg.wait_for_timeout(80)
    pg.click('text=سلّم الاختبار'); pg.click('text=تأكيد التسليم'); pg.wait_for_timeout(300)
    ok(pg.locator('.score-big').count()==1,'exam result')
    for w,f in ((1280,'t_course.png'),(390,'t_m.png')):
        pg.set_viewport_size({'width':w,'height':900}); pg.goto(B+'#b/taqniyat/course'); pg.wait_for_timeout(400); pg.screenshot(path='/home/claude/shots/'+f)
    pg.set_viewport_size({'width':390,'height':900}); pg.goto(B+'#b/taqniyat/unit-u3-compare'); pg.wait_for_timeout(300)
    ok(pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'),'no horizontal page scroll on phone (compare)')
    print('ERR',errs,'FAILS',len(fails))
    br.close()
