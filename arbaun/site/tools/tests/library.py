# عزل الكتب: يحتاج نسخة اختبار فيها كتاب ثانٍ جاهز (انظر README، «اختبار المكتبة») على المنفذ 8081
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8081/'
fails=[]
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m)
    if not c: fails.append(m)
with sync_playwright() as p:
    br=p.chromium.launch(); ctx=br.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    # preexisting legacy progress (simulate user of v1)
    pg.goto(B+'#welcome'); pg.evaluate("""localStorage.setItem('masar-tarbawi:v1:qver','2');localStorage.setItem('masar-tarbawi:v1:answers',JSON.stringify({'u1-q01':{c:0,ok:true,t:1},'u1-q02':{c:1,ok:false,t:2}}));localStorage.setItem('masar-tarbawi:v1:night','false');localStorage.setItem('masar-tarbawi:v1:favs','["u2"]')""")
    pg.goto(B+'#course'); pg.wait_for_timeout(500)
    ok(pg.evaluate('location.hash')=='#b/harthi/course','legacy #course -> harthi')
    ok('أجبت عن ٢ من ٤٠' in pg.inner_text('.course-hero'),'legacy progress kept (2/40)')
    # go to book 2
    pg.goto(B+'#library'); pg.wait_for_timeout(300)
    cards=pg.locator('.book-card'); ok(cards.count()==2,'two cards')
    ok('أجبت عن ٢ من ٤٠' in cards.nth(0).inner_text(),'card1 progress 2/40')
    ok('لم تبدأ بعد' in cards.nth(1).inner_text(),'card2 untouched')
    cards.nth(1).locator('button.primary').click(); pg.wait_for_timeout(600)
    ok(pg.evaluate('location.hash')=='#b/zahrani/course','opened book2')
    ok('أ.د. اختبار الزهراني' in pg.inner_text('.course-hero'),'book2 author shown')
    ok('ست وحدات' in pg.inner_text('.course-hero'),'six units phrase')
    ok('أجبت عن ٠ من ٣٥' in pg.inner_text('.course-hero'),'book2 progress zero')
    ok(pg.locator('.course-hero').count()==1 and pg.locator('.stage').count()==0,'single whole-course entry (hero)')
    # answer 3 questions in book2
    pg.goto(B+'#b/zahrani/unit-u1-practice'); pg.wait_for_timeout(400)
    for i in range(3):
        pg.locator('.quiz-option').first.click(); pg.click('#checkBtn'); pg.wait_for_timeout(100)
        if i<2: pg.locator('button[data-ic=next]').click(); pg.wait_for_timeout(100)
    z=pg.evaluate("JSON.parse(localStorage.getItem('masar-tarbawi:v1:b:zahrani:answers'))")
    ok(len(z)==3,'book2 answers in own namespace (3)')
    h=pg.evaluate("JSON.parse(localStorage.getItem('masar-tarbawi:v1:answers'))")
    ok(len(h)==2,'book1 answers untouched (2)')
    ok(pg.evaluate("localStorage.getItem('masar-tarbawi:v1:lastBook')")=='"zahrani"','lastBook=zahrani')
    # exam in book2
    pg.goto(B+'#b/zahrani/unit-u2-exam'); pg.wait_for_timeout(300)
    pg.locator('button[data-ic=play]').click(); pg.wait_for_timeout(300)
    ok(pg.locator('#timer').count()==1,'book2 exam running')
    pg.goto(B+'#library'); pg.wait_for_timeout(300)
    ok('محاولة اختبار جارية' in pg.locator('.book-card').nth(1).inner_text(),'card2 shows running exam')
    ok('محاولة اختبار جارية' not in pg.locator('.book-card').nth(0).inner_text(),'card1 no exam')
    # switch back to book1: data correct
    pg.goto(B+'#b/harthi/unit-u7-home'); pg.wait_for_timeout(500)
    ok('الوحدة السابعة' in pg.inner_text('main'),'book1 unit7 exists after switching')
    pg.goto(B+'#b/zahrani/unit-u7-home'); pg.wait_for_timeout(400)
    ok(pg.evaluate('location.hash').startswith('#b/zahrani/') and 'المقرر كله' in pg.inner_text('main h1'),'book2 unit7 missing -> course page')
    # favorites isolation
    pg.goto(B+'#b/zahrani/course'); pg.wait_for_timeout(300)
    ok('اضغط النجمة' in pg.inner_text('.dash'),'book2 favs empty')
    # reset in book2
    pg.goto(B+'#b/zahrani/about'); pg.wait_for_timeout(300)
    pg.click('#resetBox button'); pg.click('text=نعم، امسح التقدم'); pg.wait_for_timeout(300)
    ks=pg.evaluate('Object.keys(localStorage)')
    ok(not any(k.startswith('masar-tarbawi:v1:b:zahrani:') and not k.endswith('qver') for k in ks),'book2 reset cleared its keys')
    ok(len(pg.evaluate("JSON.parse(localStorage.getItem('masar-tarbawi:v1:answers'))"))==2,'book1 survives book2 reset')
    ok(pg.evaluate("localStorage.getItem('masar-tarbawi:v1:night')")=='false','global night kept')
    # answer again in book2, then reset book1
    pg.goto(B+'#b/zahrani/unit-u1-practice'); pg.wait_for_timeout(300)
    pg.locator('.quiz-option').first.click(); pg.click('#checkBtn'); pg.wait_for_timeout(100)
    pg.goto(B+'#b/harthi/about'); pg.wait_for_timeout(400)
    pg.click('#resetBox button'); pg.click('text=نعم، امسح التقدم'); pg.wait_for_timeout(300)
    ok(pg.evaluate("localStorage.getItem('masar-tarbawi:v1:answers')") is None,'book1 reset cleared book1')
    ok(len(pg.evaluate("JSON.parse(localStorage.getItem('masar-tarbawi:v1:b:zahrani:answers'))"))==1,'book2 survives book1 reset')
    ok(pg.evaluate("localStorage.getItem('masar-tarbawi:v1:lastBook')") is not None and pg.evaluate("localStorage.getItem('masar-tarbawi:v1:night')")=='false','globals survive book1 reset')
    # back button across books
    pg.goto(B+'#b/zahrani/bank'); pg.wait_for_timeout(300); pg.goto(B+'#b/harthi/mock'); pg.wait_for_timeout(300)
    pg.go_back(); pg.wait_for_timeout(500)
    ok(pg.evaluate('location.hash')=='#b/zahrani/bank' and 'كتاب تجريبي' in pg.title(),'back button returns to book2 bank')
    # source viewer uses book dir
    pg.goto(B+'#b/zahrani/unit-u1-maps'); pg.wait_for_timeout(300)
    pg.locator('.sourcebtn').first.click(); pg.wait_for_timeout(400)
    ok('books/zahrani/pages/' in pg.get_attribute('#sourceImage','src') and pg.evaluate("document.getElementById('sourceImage').naturalWidth")>0,'source image from book dir')
    pg.keyboard.press('Escape')
    # cross-tab
    pg2=ctx.new_page(); pg2.goto(B+'#b/zahrani/course'); pg2.wait_for_timeout(500)
    pg.goto(B+'#b/zahrani/unit-u2-practice'); pg.wait_for_timeout(300)
    pg.locator('.quiz-option').first.click(); pg.click('#checkBtn'); pg.wait_for_timeout(500)
    ok('أجبت عن ٢ من ٣٥' in pg2.inner_text('.course-hero'),'other tab updated (book2)')
    # bad book id
    pg.goto(B+'#b/nosuch/course'); pg.wait_for_timeout(300); ok('اختر الكتاب' in pg.inner_text('main h1'),'unknown book -> library')
    # skip welcome
    pg.goto(B+'#welcome'); pg.wait_for_timeout(200); pg.check('.wl-skip input'); pg.goto(B); pg.wait_for_timeout(300)
    ok('اختر الكتاب' in pg.inner_text('main h1'),'skipWelcome -> library')
    print('ERRORS',errs); print('FAILS',len(fails))
    br.close()
