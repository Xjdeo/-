import asyncio
from playwright.async_api import async_playwright
B='http://127.0.0.1:8080/'; NS='masar-tarbawi:v1:'
res=[]
def ok(n,c,i=''): res.append(('PASS' if c else 'FAIL')+' '+n+(' — '+str(i) if i else ''))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1300,'height':900})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(B+'#course'); await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(300)
        ok('course has one whole-course hero (no stage cards)', await pg.locator('.course-hero').count()==1 and await pg.locator('.stage').count()==0)
        await pg.click('.course-hero button:has-text("خرائط المفاهيم")'); await pg.wait_for_timeout(300)
        ok('hero maps button opens whole-course maps', 'unit-all-maps' in pg.url)
        nav=await pg.locator('#nav').inner_text()
        ok('nav labels', 'الاختبار الشامل' in nav and 'خلاصة المقرر' in nav, nav.replace('\n','|'))
        ok('badge', 'الكل' in await pg.locator('#chapterBadge').inner_text())
        # practice
        await pg.goto(B+'#unit-all-practice'); await pg.wait_for_timeout(300)
        ok('all round 10', await pg.locator('.rdot').count()==10)
        ok('unit badge shown', await pg.locator('.qcard .ch-badge').count()==1)
        await pg.locator('.quiz-option').nth(0).click(); await pg.click('#checkBtn'); await pg.wait_for_timeout(200)
        ok('feedback', await pg.locator('.quiz-feedback').count()==1)
        await pg.click('text=تدرّب بحرية'); await pg.wait_for_timeout(200)
        t=await pg.locator('p.small[aria-live]').inner_text(); ok('free all 40', '٤٠' in t, t)
        await pg.select_option('select[aria-label="الوحدة أو المحور"]','u4'); await pg.wait_for_timeout(200)
        t=await pg.locator('p.small[aria-live]').inner_text(); ok('filter unit u4 => 8', '٨ أسئلة' in t, t)
        await pg.select_option('select[aria-label="الوحدة أو المحور"]','u6:1'); await pg.wait_for_timeout(200)
        t=await pg.locator('p.small[aria-live]').inner_text(); ok('filter u6 topic1 => 1', 'سؤال واحد' in t, t)
        # maps continuous
        await pg.goto(B+'#unit-all-maps'); await pg.wait_for_timeout(300)
        ok('maps 1 of 32', '١ من ٣٢' in await pg.locator('.eyebrow').inner_text())
        ok('optgroups 7', await pg.locator('select[aria-label="اختر محور الخريطة"] optgroup').count()==7)
        for i in range(5): await pg.click('button[data-ic=next]'); await pg.wait_for_timeout(80)
        ok('crossing note at end of unit1', 'ينقلك' in await pg.locator('#main').inner_text())
        await pg.click('button[data-ic=next]'); await pg.wait_for_timeout(150)
        ok('moved to unit 2', 'الوحدة الثانية' in await pg.locator('.eyebrow').inner_text(), await pg.locator('.eyebrow').inner_text())
        await pg.click('text=تدرّب على أسئلة هذا المحور'); await pg.wait_for_timeout(300)
        ok('practice topic from all-maps stays in all scope', 'unit-all-practice' in pg.url and await pg.locator('.empty-box').count()==0, pg.url)
        await pg.click('text=راجع المحور'); await pg.wait_for_timeout(300)
        ok('review topic returns to all maps', 'unit-all-maps' in pg.url)
        # compare
        await pg.goto(B+'#unit-all-compare'); await pg.wait_for_timeout(300)
        n=await pg.locator('select[aria-label="اختر المقارنة"] option').count(); ok('22 comparisons', n==22, n)
        await pg.click('text=المقارنة التالية'); await pg.wait_for_timeout(150)
        ok('compare next', '٢ من ٢٢' in await pg.locator('.eyebrow').inner_text())
        # figures
        await pg.goto(B+'#unit-all-figures'); await pg.wait_for_timeout(300)
        n=await pg.locator('#figBody tr').count(); ok('20 figures', n==20, n)
        # summary
        await pg.goto(B+'#unit-all-summary'); await pg.wait_for_timeout(300)
        ok('summary 7 unit sections', await pg.locator('.sum-unit').count()==7)
        ok('summary 32 topic panels', await pg.locator('.sum-unit section.panel').count()==32, await pg.locator('.sum-unit section.panel').count())
        # exam tab redirect
        await pg.goto(B+'#unit-all-exam'); await pg.wait_for_timeout(300)
        ok('exam -> mock', 'الاختبار الشامل' in await pg.locator('h1').inner_text())
        # dialog entry
        ok('units dialog removed', await pg.locator('#chapterDialog').count()==0 and await pg.evaluate("typeof M.openUnits")=='undefined')
        # shared stats: answer in all counted in unit
        st=await pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('%sanswers')))"%NS)
        ok('answer stored globally', len(st)==1, st)
        print('\n'.join(res)); print('ERR',errs)
        m=await b.new_page(viewport={'width':390,'height':844})
        for h in ['#unit-all-maps','#unit-all-compare','#unit-all-practice','#unit-all-summary','#course']:
            await m.goto(B+h); await m.wait_for_timeout(250); print(h, await m.evaluate("document.documentElement.scrollWidth"))
        await m.goto(B+'#unit-all-maps'); await m.wait_for_timeout(250); await m.screenshot(path='/home/claude/shots/new/all_maps_m.png')
        await pg.goto(B+'#unit-all-home'); await pg.wait_for_timeout(300); await pg.screenshot(path='/home/claude/shots/new/all_home.png',full_page=True)
        await b.close()
asyncio.run(main())
