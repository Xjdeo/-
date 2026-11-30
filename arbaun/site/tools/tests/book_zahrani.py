from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8080/'
fails=[]
def ok(c,m):
    if not c: fails.append(m); print('FAIL',m)
with sync_playwright() as p:
    br=p.chromium.launch(); pg=br.new_page(viewport={'width':1280,'height':900})
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto(B+'#library'); pg.wait_for_timeout(400)
    ok('مدقق' in pg.locator('.book-card').nth(1).inner_text(),'reviewed label')
    routes=['course','bank','mock','figures','about']+[f'unit-{u}-{t}' for u in ['u1','u2','u3','u4','u5','u6','all'] for t in ['home','practice','exam','maps','compare','figures','summary']]
    for r in routes:
        pg.goto(B+'#b/zahrani/'+r); pg.wait_for_timeout(250)
        t=pg.inner_text('main'); ok(len(t)>200,'empty '+r)
        ok('undefined' not in t and 'NaN' not in t and 'null' not in t,'bad text in '+r+': '+next((w for w in ['undefined','NaN','null'] if w in t),''))
    # walk all map topics in all scope
    pg.goto(B+'#b/zahrani/unit-all-maps'); pg.wait_for_timeout(300)
    n=pg.locator('main select:not(#scopeSel) option').count(); ok(n==30,'all topics count %d'%n)
    for i in range(n):
        pg.select_option('main select:not(#scopeSel)',str(i)); pg.wait_for_timeout(60)
        for b in range(pg.locator('.branch').count()):
            pg.locator('.branch').nth(b).click(); pg.wait_for_timeout(30)
    # comparisons all
    pg.goto(B+'#b/zahrani/unit-all-compare'); pg.wait_for_timeout(300)
    ok(pg.locator('main select:not(#scopeSel) option').count()==26,'cmp count %d'%pg.locator('main select:not(#scopeSel) option').count())
    # mock presets
    pg.goto(B+'#b/zahrani/mock'); pg.wait_for_timeout(300)
    pg.click('text=نطاق الاختبار النصفي'); pg.wait_for_timeout(200)
    checked=[c.is_checked() for c in pg.locator('.chips input').all()]
    ok(checked==[True]*4+[False]*2,'midterm preset %s'%checked)
    ok('٢٨ سؤالًا' in pg.inner_text('main'),'midterm avail 28: '+pg.inner_text('main .panel').split('\n')[-3] if pg.locator('main .panel').count() else '')
    pg.click('text=نطاق الاختبار النهائي'); pg.wait_for_timeout(200)
    ok(all(c.is_checked() for c in pg.locator('.chips input').all()),'final preset')
    # harthi has no presets
    pg.goto(B+'#b/harthi/mock'); pg.wait_for_timeout(400); ok(pg.locator('.presets').count()==0,'no presets in harthi')
    # source page 54
    pg.goto(B+'#b/zahrani/unit-u6-maps'); pg.wait_for_timeout(300); pg.evaluate('M.source(54)'); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.getElementById('sourceImage').naturalWidth")>0,'p54 image')
    ok(pg.locator('#srcNext').is_disabled(),'next disabled at 54')
    pg.keyboard.press('Escape')
    # summary all units count
    pg.goto(B+'#b/zahrani/unit-all-summary'); pg.wait_for_timeout(300); ok(pg.locator('.sum-unit').count()==6,'six summary units')
    # bank count
    pg.goto(B+'#b/zahrani/bank'); pg.wait_for_timeout(300); ok('٤٨ سؤالًا' in pg.inner_text('main'),'bank 48')
    pg.goto(B+'#b/zahrani/about'); pg.wait_for_timeout(300); ok('مدقق' in pg.inner_text('main'),'about status reviewed'); ok('مراجع المذكرة' not in pg.inner_text('main'),'no refs section')
    # unit exam runs & finishes
    pg.goto(B+'#b/zahrani/unit-u4-exam'); pg.wait_for_timeout(300); pg.locator('button[data-ic=play]').click(); pg.wait_for_timeout(200)
    for i in range(5):
        pg.locator('.quiz-option').first.click(); pg.wait_for_timeout(80)
        if i<4: pg.locator('button[data-ic=next]').click(); pg.wait_for_timeout(80)
    pg.click('text=سلّم الاختبار'); pg.click('text=تأكيد التسليم'); pg.wait_for_timeout(300)
    ok(pg.locator('.score-big').count()==1,'exam result')
    for w,f in ((1280,'z_course.png'),(390,'z_m.png')):
        pg.set_viewport_size({'width':w,'height':900}); pg.goto(B+'#b/zahrani/course'); pg.wait_for_timeout(400); pg.screenshot(path='/home/claude/shots/'+f,full_page=False)
    pg.set_viewport_size({'width':1280,'height':900}); pg.goto(B+'#b/zahrani/unit-u5-maps'); pg.wait_for_timeout(300); pg.locator('.branch').nth(1).click(); pg.wait_for_timeout(200); pg.screenshot(path='/home/claude/shots/z_map.png')
    pg.goto(B+'#b/zahrani/unit-u6-compare'); pg.wait_for_timeout(300); pg.select_option('main select:not(#scopeSel)',index=2); pg.wait_for_timeout(200); pg.screenshot(path='/home/claude/shots/z_cmp.png')
    print('ERR',errs,'FAILS',len(fails))
    br.close()
