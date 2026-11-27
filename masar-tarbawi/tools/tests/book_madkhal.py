from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8080/'
fails=[]
def ok(c,m):
    if not c: fails.append(m); print('FAIL',m)
U=['u%d'%i for i in range(1,7)]
with sync_playwright() as p:
    br=p.chromium.launch(); pg=br.new_page(viewport={'width':1280,'height':900})
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto(B+'#library'); pg.wait_for_timeout(400)
    card=pg.locator('.book-card', has_text='ربيع شكير').inner_text()
    ok('ربيع شكير' in card and 'مدخل' in card,'library card madkhal: '+card[:80])
    routes=['course','bank','mock','figures','about']+[f'unit-{u}-{t}' for u in U+['all'] for t in ['home','practice','exam','maps','compare','figures','summary']]
    for r in routes:
        pg.goto(B+'#b/madkhal/'+r); pg.wait_for_timeout(200)
        t=pg.inner_text('main'); ok(len(t)>100,'empty '+r)
        ok('undefined' not in t and 'NaN' not in t and 'null' not in t,'bad text in '+r+': '+next((w for w in ['undefined','NaN','null'] if w in t),''))
    pg.goto(B+'#b/madkhal/unit-all-maps'); pg.wait_for_timeout(300)
    n=pg.locator('main .lb-list [role=option], main select:not(#scopeSel) option').count()
    sel=pg.locator('main select:not(#scopeSel)').first.evaluate('s=>s.options.length'); ok(sel==26,'all topics count %d'%sel)
    for i in range(sel):
        pg.evaluate("(i)=>{const s=document.querySelector('main select:not(#scopeSel)');s.value=String(i);s.dispatchEvent(new Event('change',{bubbles:true}))}",i); pg.wait_for_timeout(40)
        for b in range(pg.locator('.branch').count()):
            pg.locator('.branch').nth(b).click(); pg.wait_for_timeout(20)
    pg.goto(B+'#b/madkhal/unit-all-compare'); pg.wait_for_timeout(300)
    c=pg.locator('main select:not(#scopeSel)').first.evaluate('s=>s.options.length'); ok(c==11,'cmp count %d'%c)
    for i in range(c):
        pg.evaluate("(i)=>{const s=document.querySelector('main select:not(#scopeSel)');s.selectedIndex=i;s.dispatchEvent(new Event('change',{bubbles:true}))}",i); pg.wait_for_timeout(40)
        ok(pg.locator('main table').count()>=1,'cmp %d has no table'%i)
    for pgno,disabled in ((23,'next'),(3,'prev')):
        pg.goto(B+'#b/madkhal/unit-u6-maps'); pg.wait_for_timeout(300); pg.evaluate('M.source(%d)'%pgno); pg.wait_for_timeout(400)
        ok(pg.evaluate("document.getElementById('sourceImage').naturalWidth")>0,'p%d image'%pgno)
        ok(pg.locator('#srcNext' if disabled=='next' else '#srcPrev').is_disabled(),disabled+' disabled at %d'%pgno)
        pg.keyboard.press('Escape')
    pg.goto(B+'#b/madkhal/bank'); pg.wait_for_timeout(500)
    nq=pg.evaluate("(MASAR.questions||[]).length"); ok(nq==30,'bank count %d'%nq)
    from collections import Counter
    cu=pg.evaluate("Object.entries((MASAR.questions||[]).reduce((a,q)=>{a[q.unit]=(a[q.unit]||0)+1;return a},{}))")
    ok(dict(cu)=={'u1':4,'u2':3,'u3':5,'u4':5,'u5':3,'u6':10},'per-unit %s'%cu)
    ok(pg.evaluate("MASAR.questions.every(q=>q.options&&q.options.length==4)") if pg.evaluate("!!(MASAR.questions[0]&&MASAR.questions[0].options)") else True,'4 options')
    pg.goto(B+'#b/madkhal/unit-u6-practice'); pg.wait_for_timeout(400)
    ok(len(pg.inner_text('main'))>150,'u6 practice renders')
    pg.goto(B+'#b/madkhal/unit-all-exam'); pg.wait_for_timeout(400)
    ok(len(pg.inner_text('main'))>150,'exam renders')
    pg.goto(B+'#b/madkhal/unit-all-summary'); pg.wait_for_timeout(300); ok(pg.locator('.sum-unit').count()==6,'6 summary units %d'%pg.locator('.sum-unit').count())
    pg.goto(B+'#b/madkhal/about'); pg.wait_for_timeout(300)
    t=pg.inner_text('main'); ok('مدقق' in t,'about status'); ok('مراجع المذكرة' in t,'refs section'); ok('ربيع شكير' in t,'author'); ok('نماء' in t,'center')
    ok(pg.locator('.issues li').count()>=10,'audit notes shown %d'%pg.locator('.issues li').count())
    for w,f in ((1280,'d_course.png'),(390,'d_m.png')):
        pg.set_viewport_size({'width':w,'height':900}); pg.goto(B+'#b/madkhal/course'); pg.wait_for_timeout(400); pg.screenshot(path='/home/claude/shots/'+f)
    pg.set_viewport_size({'width':390,'height':900})
    for r in ('unit-u6-compare','unit-u4-compare','unit-u3-compare'):
        pg.goto(B+'#b/madkhal/'+r); pg.wait_for_timeout(300)
        ok(pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'),'no horizontal page scroll on phone '+r)
    print('ERR',errs,'FAILS',len(fails))
    br.close()
