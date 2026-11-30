import asyncio
from playwright.async_api import async_playwright
B='http://127.0.0.1:8080/'
res=[]
def ok(n,c,i=''): res.append(('PASS' if c else 'FAIL')+' '+n+(' — '+str(i) if i else ''))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':900})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(B+'#course'); await pg.evaluate("localStorage.clear();localStorage.setItem('masar-tarbawi:v1:qver','2')"); await pg.reload(); await pg.wait_for_timeout(500)
        # fonts loaded locally
        fonts=await pg.evaluate("document.fonts.ready.then(()=>[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family+' '+f.weight))")
        ok('local fonts loaded', any('Amiri' in f for f in fonts) and any('Plex' in f for f in fonts), sorted(set(fonts))[:6])
        # round: skip all, finish
        await pg.goto(B+'#unit-u3-practice'); await pg.wait_for_timeout(300)
        await pg.locator('.quiz-option').nth(0).click(); await pg.click('#checkBtn'); await pg.wait_for_timeout(150)
        for i in range(3): await pg.click('button[data-ic=next]'); await pg.wait_for_timeout(100)
        ok('finish enabled without answering last', not await pg.locator('button[data-ic=finish]').is_disabled())
        await pg.click('button[data-ic=finish]'); await pg.wait_for_timeout(200)
        t=await pg.locator('.round-end').inner_text()
        ok('round end skipped count', 'تخطيت ٣' in t, t[:160])
        wrong=await pg.locator('article.review').count()
        ok('wrong listed with answers or none', ('أخطأت' in t and wrong==1) or ('لا أخطاء' in t and wrong==0), (wrong,))
        # confirm list
        await pg.goto(B+'#unit-u2-exam'); await pg.click('text=ابدأ الاختبار'); await pg.wait_for_timeout(200)
        await pg.locator('.quiz-option').nth(0).click(); await pg.wait_for_timeout(100)
        await pg.click('text=سلّم الاختبار'); await pg.wait_for_timeout(150)
        c=await pg.locator('.confirm').inner_text(); ok('confirm lists unanswered numbers', '٢، ٣، ٤' in c or '٢، ٣،' in c, c[:120])
        await pg.locator('.confirm .row-link').first.click(); await pg.wait_for_timeout(150)
        ok('jump from confirm list', 'سؤال ٢ من' in await pg.locator('.mock-q .counter').inner_text())
        # figures sort
        await pg.goto(B+'#figures'); await pg.wait_for_timeout(200)
        first=await pg.locator('#figBody tr td strong').first.inner_text()
        await pg.click('text=حسب الاسم'); await pg.wait_for_timeout(200)
        first2=await pg.locator('#figBody tr td strong').first.inner_text()
        ok('figures sort by name changes order', first!=first2, (first,first2))
        await pg.fill('input[type=search]','بافلوف'); await pg.wait_for_timeout(150)
        ok('count n of t', 'من ٢٠' in await pg.locator('#figCount').inner_text(), await pg.locator('#figCount').inner_text())
        # keyboard navigation
        await pg.goto(B+'#unit-u1-practice'); await pg.wait_for_timeout(300)
        seq=[]
        await pg.keyboard.press('Tab')
        for i in range(40):
            d=await pg.evaluate("(()=>{const e=document.activeElement;const cs=getComputedStyle(e);return {tag:e.tagName,txt:(e.innerText||e.value||e.getAttribute('aria-label')||'').trim().slice(0,22),outline:cs.outlineStyle!=='none'||cs.boxShadow!=='none'}})()")
            seq.append(d); await pg.keyboard.press('Tab')
        reach_opt=any(x['tag']=='INPUT' for x in seq)
        ok('keyboard reaches answer options', reach_opt)
        nofocus=[x for x in seq if not x['outline'] and x['tag'] not in ('INPUT','BODY')]
        ok('visible focus indicator on tabbable elements', len(nofocus)==0, nofocus[:4])
        print('tab order:', ' → '.join(x['txt'] or x['tag'] for x in seq[:22]))
        # dialog keyboard: the source viewer closes with Escape (the units dialog was removed in v39)
        await pg.evaluate("M.source(25)"); await pg.wait_for_timeout(200)
        ok('source dialog opens', await pg.locator('#sourceDialog[open]').count()==1)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(150)
        ok('Escape closes source dialog', await pg.locator('#sourceDialog[open]').count()==0)
        # route focus
        await pg.goto(B+'#course'); await pg.wait_for_timeout(200); await pg.click('.course-hero .primary'); await pg.wait_for_timeout(300)
        ok('focus moves to main on navigation', await pg.evaluate("document.activeElement.id")=='main')
        print('\n'.join(res)); print('ERR',errs)
        await b.close()
asyncio.run(main())
