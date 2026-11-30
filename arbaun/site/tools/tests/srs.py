# التكرار المتباعد (ليتنر): جدولة الأيام، المراجعة، عدّاد المكتبة، الإجابات القديمة. يحتاج الخادم على 8080.
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8080/'
NS="masar-tarbawi:v1:b:qiyada:"
fails=[]
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m)
    if not c: fails.append(m)
DAY=86400000
with sync_playwright() as p:
    br=p.chromium.launch(); ctx=br.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    # ساعة قابلة للتحكم
    ctx.add_init_script("""(()=>{const R=Date;let off=+(sessionStorage.getItem('off')||0);
      class D extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+off)}static now(){return R.now()+off}}
      window.Date=D;window.__adv=d=>{off+=d*86400000;sessionStorage.setItem('off',off)}})()""")
    pg.goto(B+'#library'); pg.wait_for_timeout(500)
    pg.evaluate("localStorage.clear()"); pg.goto(B+'#library'); pg.wait_for_timeout(500)
    def ans(): return pg.evaluate(f"JSON.parse(localStorage.getItem('{NS}answers')||'{{}}')")
    def srs(): return pg.evaluate(f"JSON.parse(localStorage.getItem('{NS}srs')||'{{}}')")
    def day(): return pg.evaluate("Math.floor(Date.UTC(new Date().getFullYear(),new Date().getMonth(),new Date().getDate())/864e5)")
    def answer(right):
        # يختار الصحيح أو خطأً عبر قراءة السؤال الظاهر
        qid=pg.evaluate("document.querySelector('input[type=radio]').name.replace('opt-','')")
        corr=pg.evaluate(f"(MASAR_Q||null)") if False else None
        return qid
    # أجب عن ٣ أسئلة من الوحدة الأولى في تدريب حر: واحد صحيح واثنان خطأ
    pg.goto(B+'#b/qiyada/unit-u2-practice'); pg.wait_for_timeout(700)
    pg.evaluate("document.querySelector('.round-seg button:nth-child(2)').click()"); pg.wait_for_timeout(300)
    qs=pg.evaluate("fetch('books/qiyada/data/questions.js').then(r=>r.text())")
    import re,json
    # استخرج الإجابات الصحيحة من الملف
    m=re.findall(r'"id":\s*"(u2-q\d+)".*?"correct":\s*(\d)',qs,re.S)
    corr={a:int(b) for a,b in m}
    ok(len(corr)>=7,'قرأت إجابات u2 الصحيحة (%d)'%len(corr))
    def do(right):
        qid=pg.evaluate("document.querySelector('input[type=radio]').name.replace('opt-','')")
        c=corr[qid]; pick=c if right else (c+1)%4
        pg.locator('.quiz-option').nth(pick).click(); pg.click('#checkBtn'); pg.wait_for_timeout(150)
        return qid
    q1=do(True); pg.locator('button[data-ic=next]').click(); pg.wait_for_timeout(150)
    q2=do(False); pg.locator('button[data-ic=next]').click(); pg.wait_for_timeout(150)
    q3=do(False)
    s=srs(); t=day()
    ok(s[q1]=={'box':2,'due':t+2},'صحيح لأول مرة: صندوق ٢ بعد يومين')
    ok(s[q2]=={'box':1,'due':t+1} and s[q3]=={'box':1,'due':t+1},'الخطأ: صندوق ١ غدًا')
    pg.goto(B+'#library'); pg.wait_for_timeout(500)
    ok('لا مراجعة مستحقة اليوم' in pg.inner_text('.book-card.is-current'),'لا مستحق اليوم في بطاقة المكتبة')
    # بعد يوم: السؤالان الخاطئان مستحقان
    pg.evaluate("__adv(1)"); pg.reload(); pg.wait_for_timeout(500)
    card=pg.inner_text('.book-card.is-current'); ok('مستحق للمراجعة اليوم: سؤالان' in card,'عدّاد المكتبة = ٢ بعد يوم')
    ok(pg.locator('.book-card button:has-text("مراجعة اليوم")').count()==1,'زر مراجعة اليوم في البطاقة')
    pg.locator('.book-card button:has-text("مراجعة اليوم")').click(); pg.wait_for_timeout(1200)
    ok(pg.evaluate('location.hash').endswith('unit-all-practice'),'الزر يفتح جلسة المراجعة')
    ok('مراجعة اليوم' in pg.inner_text('#main') and '٢' in pg.inner_text('.qmeta'),'جلسة من سؤالين')
    ids=pg.evaluate("document.querySelector('input[type=radio]').name.replace('opt-','')")
    # السؤال الأول: صحيح → صندوق ٢ بعد ٢ يوم؛ الثاني: خطأ → صندوق ١ غدًا
    first=do(True); pg.locator('button[data-ic=next]').click(); pg.wait_for_timeout(150)
    second=do(False)
    s=srs(); t=day()
    ok(s[first]=={'box':2,'due':t+2},'مراجعة صحيحة: صندوق ٢ (+٢)')
    ok(s[second]=={'box':1,'due':t+1},'مراجعة خاطئة: يبقى الصندوق ١ غدًا')
    a=ans(); ok(a[first]['ok'] is True and a[second]['ok'] is False,'المراجعة تحدّث آخر إجابة')
    pg.locator('button:has-text("أنهِ الجولة")').click(); pg.wait_for_timeout(300)
    ok('لا شيء مستحق اليوم بعد هذه الجولة' in pg.inner_text('#main'),'نهاية الجولة تذكر المتبقي')
    # الإجابة الصحيحة قبل الموعد لا ترفع الصندوق
    pg.goto(B+'#b/qiyada/unit-u2-practice'); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('.round-seg button:nth-child(2)').click()"); pg.wait_for_timeout(200)
    pg.evaluate(f"M.reviewOne('u2','{first}')"); pg.wait_for_timeout(300)
    pg.evaluate(f"M.retryQ('{first}')"); pg.wait_for_timeout(200)
    do(True); s2=srs()
    ok(s2[first]==s[first],'صحيح قبل الموعد: لا يرتقي')
    # تسلسل الصناديق: ٤ تقدمات
    for k,(box,gap) in enumerate([(3,4),(4,8),(5,16),(5,16)]):
        pg.evaluate(f"__adv({s[first]['due']-day() if k==0 else gap_prev})") if False else None
    box=2; due=srs()[first]['due']
    for exp_box,gap in [(3,4),(4,8),(5,16),(5,16)]:
        cur=day(); pg.evaluate(f"__adv({due-cur})"); pg.goto(B+'#b/qiyada/unit-u2-practice'); pg.wait_for_timeout(500)
        pg.evaluate(f"M.reviewOne('u2','{first}')"); pg.wait_for_timeout(200)
        pg.evaluate(f"M.retryQ('{first}')"); pg.wait_for_timeout(200)
        do(True); e=srs()[first]; due=e['due']
        ok(e['box']==exp_box and e['due']==day()+gap,f'الصندوق {exp_box} بعد {gap} يومًا')
    # إجابات قديمة بلا srs: تُستنتج
    pg.evaluate(f"""(()=>{{const a={{}};const t=Date.now()-3*86400000;a['u2-q01']={{c:0,ok:false,t}};a['u2-q02']={{c:0,ok:true,t}};
      localStorage.setItem('{NS}answers',JSON.stringify(a));localStorage.removeItem('{NS}srs')}})()""")
    pg.goto(B+'#library'); pg.wait_for_timeout(500)
    ok('مستحق للمراجعة اليوم: سؤالان' in pg.inner_text('.book-card.is-current'),'إجابات قديمة خاطئة وصحيحة قديمة مستحقة')
    pg.evaluate(f"""(()=>{{const a={{}};a['u2-q01']={{c:0,ok:true,t:Date.now()}};localStorage.setItem('{NS}answers',JSON.stringify(a))}})()""")
    pg.reload(); pg.wait_for_timeout(500)
    ok('لا مراجعة مستحقة اليوم' in pg.inner_text('.book-card.is-current'),'صحيح اليوم (قديم) غير مستحق')
    # صفحة الوحدة والمقرر
    pg.goto(B+'#b/qiyada/unit-u2-home'); pg.wait_for_timeout(600)
    ok('لا شيء مستحق للمراجعة اليوم' in pg.inner_text('#main'),'صفحة الوحدة تذكر الموعد')
    ok(pg.locator('button:has-text("مراجعة اليوم")[disabled]').count()==1,'الزر معطّل بلا مستحق')
    ok(not errs,'لا أخطاء JS: %s'%errs)
    br.close()
print('FAILS',fails); raise SystemExit(1 if fails else 0)
