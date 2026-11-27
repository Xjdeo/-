from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8080/'
fails=[]
def ok(c,m):
    if not c: fails.append(m); print('FAIL',m)
U=['u%d'%i for i in range(1,11)]
with sync_playwright() as p:
    br=p.chromium.launch(); pg=br.new_page(viewport={'width':1280,'height':900})
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto(B+'#library'); pg.wait_for_timeout(400)
    card=pg.locator('.book-card', has_text='مقدمة في التربية')
    ok(card.count()==1,'library card muqaddima count %d'%card.count())
    if card.count():
        t=card.inner_text(); ok('المغذوي' in t and '٥٠ سؤالًا' in t,'library card muqaddima: '+t[:120])
    memo_group=pg.locator('ol.books').first.inner_text(); ok('مقدمة في التربية' in memo_group,'muqaddima listed under memos')
    routes=['course','bank','mock','figures','about']+[f'unit-{u}-{t}' for u in U+['all'] for t in ['home','practice','exam','maps','compare','figures','summary']]
    for r in routes:
        pg.goto(B+'#b/muqaddima/'+r); pg.wait_for_timeout(200)
        t=pg.inner_text('main'); ok(len(t)>100,'empty '+r)
        ok('undefined' not in t and 'NaN' not in t and 'null' not in t,'bad text in '+r+': '+next((w for w in ['undefined','NaN','null'] if w in t),''))
    pg.goto(B+'#b/muqaddima/unit-all-maps'); pg.wait_for_timeout(300)
    sel=pg.locator('main select:not(#scopeSel)').first.evaluate('s=>s.options.length'); ok(sel==36,'all topics count %d'%sel)
    for i in range(sel):
        pg.evaluate("(i)=>{const s=document.querySelector('main select:not(#scopeSel)');s.value=String(i);s.dispatchEvent(new Event('change',{bubbles:true}))}",i); pg.wait_for_timeout(40)
        for b in range(pg.locator('.branch').count()):
            pg.locator('.branch').nth(b).click(); pg.wait_for_timeout(20)
    pg.goto(B+'#b/muqaddima/unit-all-compare'); pg.wait_for_timeout(300)
    c=pg.locator('main select:not(#scopeSel)').first.evaluate('s=>s.options.length'); ok(c==19,'cmp count %d'%c)
    for i in range(c):
        pg.evaluate("(i)=>{const s=document.querySelector('main select:not(#scopeSel)');s.selectedIndex=i;s.dispatchEvent(new Event('change',{bubbles:true}))}",i); pg.wait_for_timeout(40)
        ok(pg.locator('main table').count()>=1,'cmp %d has no table'%i)
    for pgno,disabled in ((47,'next'),(1,'prev')):
        pg.goto(B+'#b/muqaddima/unit-u10-maps'); pg.wait_for_timeout(300); pg.evaluate('M.source(%d)'%pgno); pg.wait_for_timeout(400)
        ok(pg.evaluate("document.getElementById('sourceImage').naturalWidth")>0,'p%d image'%pgno)
        ok(pg.locator('#srcNext' if disabled=='next' else '#srcPrev').is_disabled(),disabled+' disabled at %d'%pgno)
        pg.keyboard.press('Escape')
    pg.goto(B+'#b/muqaddima/bank'); pg.wait_for_timeout(500)
    nq=pg.evaluate("(MASAR.questions||[]).length"); ok(nq==50,'bank count %d'%nq)
    cu=pg.evaluate("Object.entries((MASAR.questions||[]).reduce((a,q)=>{a[q.unit]=(a[q.unit]||0)+1;return a},{}))")
    ok(dict(cu)=={'u1':6,'u2':5,'u3':6,'u4':5,'u5':4,'u6':7,'u7':4,'u8':5,'u9':4,'u10':4},'per-unit %s'%cu)
    ok(pg.evaluate("MASAR.questions.every(q=>q.options&&q.options.length==4)"),'4 options')
    ne=pg.evaluate("(MASAR.exercises||[]).length"); ok(ne==20,'exercises count %d'%ne)
    for r in ('unit-u10-order','unit-u6-match','unit-all-order','unit-all-match'):
        pg.goto(B+'#b/muqaddima/'+r); pg.wait_for_timeout(300); ok(len(pg.inner_text('main'))>150,r+' renders')
    pg.goto(B+'#b/muqaddima/unit-u6-practice'); pg.wait_for_timeout(400); ok(len(pg.inner_text('main'))>150,'u6 practice renders')
    pg.goto(B+'#b/muqaddima/unit-all-exam'); pg.wait_for_timeout(400); ok(len(pg.inner_text('main'))>150,'exam renders')
    pg.goto(B+'#b/muqaddima/unit-all-summary'); pg.wait_for_timeout(300); ok(pg.locator('.sum-unit').count()==10,'10 summary units %d'%pg.locator('.sum-unit').count())
    pg.goto(B+'#b/muqaddima/about'); pg.wait_for_timeout(300)
    t=pg.inner_text('main'); ok('مدقق' in t,'about status'); ok('مراجع المذكرة' in t,'refs section'); ok('المغذوي' in t,'author')
    ok(pg.locator('.issues li').count()>=10,'audit notes shown %d'%pg.locator('.issues li').count())
    pg.set_viewport_size({'width':390,'height':900})
    for r in ('unit-u1-compare','unit-u3-compare','unit-u10-compare','unit-u1-match'):
        pg.goto(B+'#b/muqaddima/'+r); pg.wait_for_timeout(300)
        ok(pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'),'no horizontal page scroll on phone '+r)
    print('ERR',errs,'FAILS',len(fails))
    br.close()
