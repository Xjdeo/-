import asyncio, json
from playwright.async_api import async_playwright
B='http://127.0.0.1:8080/'
NS='masar-tarbawi:v1:'
res=[]
def ok(name,cond,info=''):
    res.append(('PASS' if cond else 'FAIL')+' '+name+(' — '+str(info) if info else ''))
async def main():
  try:
   await run()
  finally:
   print('\n'.join(res))
async def run():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':1300,'height':900})
        errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(B); await pg.wait_for_timeout(500)
        ok('welcome first visit', await pg.locator('.welcome h1').count()==1)
        await pg.check('.wl-skip input'); await pg.goto(B); await pg.wait_for_timeout(300)
        ok('skip welcome works', await pg.locator('.course-hero').count()==1)
        # unit practice round
        await pg.goto(B+'#unit-u4-practice'); await pg.wait_for_timeout(300)
        ok('check disabled before pick', await pg.locator('#checkBtn').is_disabled())
        ok('no feedback before check', await pg.locator('.quiz-feedback').count()==0)
        await pg.locator('.quiz-option').nth(0).click()
        ok('no feedback after pick', await pg.locator('.quiz-feedback').count()==0)
        ok('check enabled after pick', not await pg.locator('#checkBtn').is_disabled())
        await pg.click('#checkBtn'); await pg.wait_for_timeout(200)
        ok('feedback shown', await pg.locator('.quiz-feedback').count()==1)
        ok('correct option marked with text', await pg.locator('.is-correct .mark').count()==1)
        ok('source button in feedback', await pg.locator('.quiz-feedback .sourcebtn').count()==1)
        # answer remaining with correct answers via data
        qs=await pg.evaluate("Math.min(10, MASAR.questions.filter(q=>q.unit==='u4').length)")
        for i in range(qs-1):
            await pg.click('button[data-ic=next]'); await pg.wait_for_timeout(100)
            corr=await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('%sps:u4'));const id=s.round.ids[s.round.i];return MASAR.questions.find(q=>q.id===id).correct})()"%NS)
            await pg.locator('.quiz-option').nth(corr).click(); await pg.click('#checkBtn'); await pg.wait_for_timeout(100)
        await pg.click('button[data-ic=finish]'); await pg.wait_for_timeout(200)
        txt=await pg.locator('.round-end').inner_text()
        ok('round end shows score', 'أنهيت الجولة' in txt, txt[:60])
        st=await pg.evaluate("JSON.parse(localStorage.getItem('%sanswers'))"%NS)
        ok('answers saved for unit', len([k for k in st if k.startswith('u4')])==qs, len(st))
        first_ok=st['u4-q01']['ok'] if 'u4-q01' in st else None
        # unit home label
        await pg.goto(B+'#unit-u4-home'); await pg.wait_for_timeout(200)
        lbl=await pg.locator('.hero .actions .primary').inner_text()
        ok('home button => تابع التدريب (اثنان من اثني عشر لم يُجَبا)', 'تابع التدريب' in lbl, lbl)
        await pg.goto(B+'#unit-u5-home'); await pg.wait_for_timeout(200)
        ok('home button => ابدأ التدريب', 'ابدأ التدريب' in await pg.locator('.hero .actions .primary').inner_text())
        # free mode filters
        await pg.goto(B+'#unit-u4-practice'); await pg.wait_for_timeout(200)
        await pg.click('text=تدرّب بحرية'); await pg.wait_for_timeout(200)
        await pg.select_option('select[aria-label="حالة الأسئلة"]','unanswered'); await pg.wait_for_timeout(200)
        ok('free unanswered shows the 2 left (round is 10 of 12)', 'سؤالان' in await pg.locator('p.small[aria-live]').inner_text(), await pg.locator('p.small[aria-live]').inner_text())
        await pg.select_option('select[aria-label="حالة الأسئلة"]','all'); await pg.wait_for_timeout(200)
        await pg.select_option('select[aria-label="المحور"]','u4:3'); await pg.wait_for_timeout(200)
        t=await pg.locator('p.small[aria-live]').inner_text()
        exp=await pg.evaluate("MASAR.questions.filter(q=>q.unit==='u4'&&q.topic===3).length")
        ok('topic filter count', {1:'سؤال واحد',2:'سؤالان'}.get(exp,'') in t, (exp,t))
        # bank filters counts
        await pg.goto(B+'#bank'); await pg.wait_for_timeout(200)
        await pg.select_option('#scopeSel','u1'); await pg.wait_for_timeout(200)
        t=await pg.locator('p.small[aria-live]').first.inner_text(); ok('bank unit filter count (12)', '١٢ سؤالًا' in t, t)
        await pg.select_option('select[aria-label="الفئة"]','figures'); await pg.wait_for_timeout(200)
        n=await pg.evaluate("MASAR.questions.filter(q=>q.unit==='u1'&&q.cat==='figures').length")
        t=await pg.locator('p.small[aria-live]').first.inner_text(); ok('bank unit+cat count', ({1:'سؤال واحد',2:'سؤالان'}.get(n) or str(n).translate(str.maketrans('0123456789','٠١٢٣٤٥٦٧٨٩'))) in t, (n,t))
        await pg.select_option('select[aria-label="حالة الأسئلة"]','wrong'); await pg.wait_for_timeout(200)
        ok('bank wrong empty message', await pg.locator('.empty-box').count()==1)
        await pg.click('.empty-box button'); await pg.wait_for_timeout(200)
        t=await pg.locator('p.small[aria-live]').first.inner_text(); ok('reset filters -> 60', '٦٠' in t, t)
        await pg.click('button:has-text("اعرض الأسئلة بإجاباتها")'); await pg.wait_for_timeout(200)
        n=await pg.locator('article.review').count(); ok('review list shows 60', n==60, (n, (await pg.locator('#main').inner_text())[:300]))
        # bank round of 10
        await pg.click('text=تدرّب سؤالًا سؤالًا'); await pg.click('text=جولات من ١٠'); await pg.wait_for_timeout(200)
        ok('bank round 10 dots', await pg.locator('.rdot').count()==10)
        # source viewer
        await pg.locator('#main .sourcebtn').first.click() if await pg.locator('#main .sourcebtn').count() else None
        await pg.evaluate("M.source(25)"); await pg.wait_for_timeout(500)
        ok('source dialog open p25', await pg.locator('#sourceDialog[open]').count()==1 and 'ص ٢٥' in await pg.locator('#sourceTitle').inner_text())
        nat=await pg.evaluate("document.getElementById('sourceImage').naturalWidth")
        ok('page image loaded', nat>500, nat)
        await pg.click('#sourceDialog >> text=إغلاق')
        # unit exam
        await pg.goto(B+'#unit-u2-exam'); await pg.wait_for_timeout(200)
        await pg.click('text=ابدأ الاختبار'); await pg.wait_for_timeout(300)
        ok('exam timer shown', await pg.locator('#timer').count()==1)
        ok('no correction during exam', await pg.locator('.quiz-feedback,.is-correct').count()==0)
        e=await pg.evaluate("JSON.parse(localStorage.getItem('%sexam:u2'))"%NS)
        ok('exam has unique ids = unit size', len(set(e['ids']))==len(e['ids'])==6 and e['units']==['u2'], e['ids'])
        await pg.locator('.quiz-option').nth(0).click(); await pg.wait_for_timeout(150)
        await pg.locator('.quiz-option').nth(1).click(); await pg.wait_for_timeout(150)
        e=await pg.evaluate("JSON.parse(localStorage.getItem('%sexam:u2'))"%NS)
        ok('answer change saved', e['ans'][e['ids'][0]]==1)
        # leave and come back: timer continues
        await pg.goto(B+'#course'); await pg.wait_for_timeout(200)
        ok('active exam banner on course', await pg.locator('.banner').count()>=1)
        # simulate time expiry
        await pg.evaluate("(()=>{const k='%sexam:u2';const e=JSON.parse(localStorage.getItem(k));e.end=Date.now()-1000;localStorage.setItem(k,JSON.stringify(e))})()"%NS)
        await pg.goto(B+'#unit-u2-exam'); await pg.wait_for_timeout(300)
        txt=await pg.locator('#main').inner_text()
        ok('auto-graded after expiry', 'انتهى الوقت' in txt)
        ok('result shows unanswered count', 'متروكة' in txt)
        ok('review items', await pg.locator('article.review').count()==6)
        # comprehensive exam
        await pg.goto(B+'#mock'); await pg.wait_for_timeout(200)
        ok('mock setup not hijacked by the unit attempt', await pg.locator('fieldset.chips').count()==1 and await pg.locator('#scopeSel').input_value()=='all')
        await pg.select_option('#mockCount','20'); await pg.click('text=ابدأ الاختبار الشامل'); await pg.wait_for_timeout(300)
        e=await pg.evaluate("JSON.parse(localStorage.getItem('%sexam:all'))"%NS)
        units=await pg.evaluate("(ids=>{const c={};ids.forEach(id=>{const u=MASAR.questions.find(q=>q.id===id).unit;c[u]=(c[u]||0)+1});return c})(%s)"%json.dumps(e['ids']))
        ok('comprehensive 20 unique', len(set(e['ids']))==20, units)
        ok('all 7 units represented', len(units)==7, units)
        ok('duration 20 min', e['dur']==20*60000)
        # answer all correctly except 2
        for i,qid in enumerate(e['ids']):
            if i<2: continue
            c=await pg.evaluate("MASAR.questions.find(q=>q.id==='%s').correct"%qid)
            await pg.evaluate("M.examGo('all',%d)"%i); await pg.evaluate("M.examPick('all',%d)"%c)
        await pg.click('text=سلّم الاختبار'); await pg.wait_for_timeout(200)
        ok('confirm panel shows unanswered', 'لم تجب عن سؤالين' in await pg.locator('.confirm').inner_text())
        await pg.click('.confirm button.primary'); await pg.wait_for_timeout(300)
        txt=await pg.locator('#main').inner_text()
        ok('score 18/20', '١٨ / ٢٠' in txt, txt[:80])
        ok('per-unit table', await pg.locator('.result-table tbody tr').count()==7)
        await pg.locator('.seg button').nth(1).click(); await pg.wait_for_timeout(200)
        ok('filter wrong => 2 items', await pg.locator('article.review').count()==2)
        await pg.click('text=أعد الاختبار بأسئلة مسحوبة جديدة'); await pg.wait_for_timeout(200)
        ok('retry starts new attempt', await pg.locator('#timer').count()==1)
        h=await pg.evaluate("JSON.parse(localStorage.getItem('%shist:all'))"%NS)
        ok('history saved', len(h)==1)
        # night mode persists
        await pg.click('#nightBtn'); await pg.goto(B+'#course'); await pg.reload(); await pg.wait_for_timeout(300)
        ok('night persists', await pg.evaluate("document.documentElement.getAttribute('data-night-mode')")=='true')
        # dashboard numbers
        await pg.goto(B+'#course'); await pg.wait_for_timeout(300)
        k=await pg.locator('.kpis').inner_text()
        ok('dashboard answered count 7', '٧' in k, k.replace('\n',' | '))
        # keyboard: radio via keyboard
        await pg.goto(B+'#unit-u1-practice'); await pg.wait_for_timeout(200)
        await pg.locator('.quiz-option input').first.focus(); await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(100)
        ok('keyboard selects option', not await pg.locator('#checkBtn').is_disabled())
        print('ERRORS',errs)
        await b.close()
asyncio.run(main())
