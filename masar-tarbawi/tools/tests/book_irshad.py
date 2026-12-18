import re
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8080/'
fails=[]
def ok(c,m):
    if not c: fails.append(m); print('FAIL',m)
U=['u%d'%i for i in range(1,8)]
DOT=re.compile(r'·\s*[٠-٩0-9]')   # النقطة الوسطى قبل رقم تُقرأ صفرًا
with sync_playwright() as p:
    br=p.chromium.launch(); pg=br.new_page(viewport={'width':1280,'height':900})
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto(B+'#library'); pg.wait_for_timeout(400)
    card=pg.locator('.book-card', has_text='نظريات التوجيه والإرشاد النفسي')
    ok(card.count()==1,'library card irshad count %d'%card.count())
    if card.count():
        t=card.inner_text(); ok('٦٧ سؤالًا' in t and 'د. حامد زهران' in t and 'فصل من كتاب' in t and 'سبع وحدات' in t and 'مدقق' in t,'library card irshad: '+t[:160])
    g=pg.locator('ol.books'); ok(g.count()==2 and 'نظريات التوجيه والإرشاد النفسي' in g.nth(1).inner_text() and 'نظريات التوجيه والإرشاد النفسي' not in g.nth(0).inner_text(),'irshad listed under the second group only')
    ok('ملخصات وفصول ومقالات' in pg.inner_text('main'),'second group title')
    routes=['course','bank','mock','figures','about']+[f'unit-{u}-{t}' for u in U+['all'] for t in ['home','practice','exam','maps','compare','figures','summary','order','match']]
    for r in routes:
        pg.goto(B+'#b/irshad/'+r); pg.wait_for_timeout(200)
        t=pg.inner_text('main'); ok(len(t)>100,'empty '+r)
        ok('undefined' not in t and 'NaN' not in t and 'null' not in t,'bad text in '+r+': '+next((w for w in ['undefined','NaN','null'] if w in t),''))
        ok(not DOT.search(t),'middle dot before a digit in '+r)
        ok('المذكرة' not in t,'word «المذكرة» in '+r+' (this book says «الفصل»)')
    pg.goto(B+'#b/irshad/unit-all-maps'); pg.wait_for_timeout(300)
    sel=pg.locator('main select:not(#scopeSel)').first.evaluate('s=>s.options.length'); ok(sel==49,'all topics count %d'%sel)
    for i in range(sel):
        pg.evaluate("(i)=>{const s=document.querySelector('main select:not(#scopeSel)');s.value=String(i);s.dispatchEvent(new Event('change',{bubbles:true}))}",i); pg.wait_for_timeout(40)
        for b in range(pg.locator('.branch').count()):
            pg.locator('.branch').nth(b).click(); pg.wait_for_timeout(20)
    pg.goto(B+'#b/irshad/unit-all-compare'); pg.wait_for_timeout(300)
    c=pg.locator('main select:not(#scopeSel)').first.evaluate('s=>s.options.length'); ok(c==31,'cmp count %d'%c)
    for i in range(c):
        pg.evaluate("(i)=>{const s=document.querySelector('main select:not(#scopeSel)');s.selectedIndex=i;s.dispatchEvent(new Event('change',{bubbles:true}))}",i); pg.wait_for_timeout(40)
        ok(pg.locator('main table').count()>=1,'cmp %d has no table'%i)
    pg.goto(B+'#b/irshad/unit-all-figures'); pg.wait_for_timeout(300)
    ok(pg.locator('#figBody tr').count()==53,'53 figures %d'%pg.locator('#figBody tr').count())
    # نافذة المصدر: الصفحات ٧٧–١١٩ بأرقام الكتاب، وفيها صفحات الأشكال
    for pgno,disabled in ((119,'next'),(77,'prev')):
        pg.goto(B+'#b/irshad/unit-u7-maps'); pg.wait_for_timeout(300); pg.evaluate('M.source(%d)'%pgno); pg.wait_for_timeout(400)
        ok(pg.evaluate("document.getElementById('sourceImage').naturalWidth")>0,'p%d image'%pgno)
        ok('p-%d.webp'%pgno in pg.get_attribute('#sourceImage','src'),'p%d src'%pgno)
        ok(pg.locator('#srcNext' if disabled=='next' else '#srcPrev').is_disabled(),disabled+' disabled at %d'%pgno)
        pg.keyboard.press('Escape')
    pg.goto(B+'#b/irshad/unit-u2-maps'); pg.wait_for_timeout(300); pg.evaluate('M.source(84)'); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.getElementById('sourceImage').naturalWidth")>0,'p84 (figure page) image'); pg.keyboard.press('Escape')
    pg.goto(B+'#b/irshad/bank'); pg.wait_for_timeout(500)
    nq=pg.evaluate("(MASAR.questions||[]).length"); ok(nq==67,'bank count %d'%nq)
    ok(pg.evaluate("MASAR.bankVersion")==1,'bank version 1')
    cu=pg.evaluate("Object.entries((MASAR.questions||[]).reduce((a,q)=>{a[q.unit]=(a[q.unit]||0)+1;return a},{}))")
    ok(dict(cu)=={'u1':4,'u2':11,'u3':9,'u4':11,'u5':7,'u6':11,'u7':14},'per-unit %s'%cu)
    ok(pg.evaluate("MASAR.questions.every(q=>q.options&&q.options.length==4&&new Set(q.options).size==4)"),'4 distinct options')
    ok(pg.evaluate("MASAR.units.every(u=>u.topics.every((t,i)=>MASAR.questions.some(q=>q.unit===u.id&&q.topic===i)))"),'every topic has a question in its own unit')
    # أسئلة «إلى أي نظرية» التسعة في المحور ٢ من الوحدة السابعة، وصفحاتها من وحدات أخرى
    wt=pg.evaluate("MASAR.questions.filter(q=>q.unit==='u7'&&q.topic===2&&q.page<118).map(q=>q.page)")
    ok(wt==[85,85,90,93,98,101,109,112,114],'which-theory questions in u7 topic 2: %s'%wt)
    ok(pg.evaluate("MASAR.questions.filter(q=>q.unit!=='u7').every(q=>{const t=MASAR.units.find(u=>u.id===q.unit).topics[q.topic];return q.page>=t.from&&q.page<=t.to})"),'question page inside its topic (units 1-6)')
    ne=pg.evaluate("(MASAR.exercises||[]).length"); ok(ne==26,'exercises count %d'%ne)
    ok(pg.evaluate("MASAR.exercises.filter(e=>e.type==='order').length")==10,'10 order drills')
    for r in ('unit-u3-order','unit-u6-match','unit-u7-match','unit-all-order','unit-all-match'):
        pg.goto(B+'#b/irshad/'+r); pg.wait_for_timeout(300); ok(pg.locator('#drsel option').count()>=1,r+' lists drills')
    pg.goto(B+'#b/irshad/unit-u7-practice'); pg.wait_for_timeout(400)
    ok(pg.locator('.rdot').count()==10 and pg.locator('.quiz-option').count()==4,'u7 practice round of 10 with 4 options')
    pg.locator('.quiz-option').nth(0).click(); pg.click('#checkBtn'); pg.wait_for_timeout(200)
    ok(pg.locator('.quiz-feedback').count()==1 and 'ص ' in pg.inner_text('.quiz-feedback'),'feedback cites a page')
    pg.goto(B+'#b/irshad/unit-u1-practice'); pg.wait_for_timeout(400); ok(pg.locator('.rdot').count()==4,'u1 practice round = 4 (unit has 4 questions) %d'%pg.locator('.rdot').count())
    pg.goto(B+'#b/irshad/unit-all-exam'); pg.wait_for_timeout(400); ok(len(pg.inner_text('main'))>150,'exam renders')
    pg.goto(B+'#b/irshad/unit-all-summary'); pg.wait_for_timeout(300)
    ok(pg.locator('.sum-unit').count()==7,'7 summary units %d'%pg.locator('.sum-unit').count())
    ok(pg.locator('.sum-unit section.panel').count()==49,'49 summary topic panels %d'%pg.locator('.sum-unit section.panel').count())
    pg.goto(B+'#b/irshad/course'); pg.wait_for_timeout(300)
    t=pg.inner_text('main'); ok('الفصل الثالث' in t and 'د. حامد زهران' in pg.inner_text('body'),'course hero names the chapter')
    pg.goto(B+'#b/irshad/about'); pg.wait_for_timeout(300)
    t=pg.inner_text('main'); ok('مدقق' in t,'about status'); ok('معتمد' not in t or 'بانتظار' in t,'not shown as approved'); ok('٦٧ سؤالًا' in t,'about bank size')
    ok(pg.locator('.issues li').count()>=40,'audit notes shown %d'%pg.locator('.issues li').count())
    pg.set_viewport_size({'width':390,'height':900})
    for r in ('course','unit-u2-compare','unit-u7-compare','unit-u6-match','unit-u3-order','unit-all-figures','unit-all-summary','unit-u7-practice','about'):
        pg.goto(B+'#b/irshad/'+r); pg.wait_for_timeout(300)
        ok(pg.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'),'no horizontal page scroll on phone '+r)
    print('ERR',errs,'FAILS',len(fails))
    br.close()
