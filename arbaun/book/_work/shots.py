from playwright.sync_api import sync_playwright
W='/tmp/claude-0/-home-user--/4d62c8fe-5f8c-5465-a753-1fddcc55849f/scratchpad/fiqh/'
B='http://127.0.0.1:8080/'
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    pg=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    routes=['', '#b/arbaun/course','#b/arbaun/summary','#b/arbaun/unit-all-home','#b/arbaun/unit-u2-home','#b/arbaun/unit-u2-practice','#b/arbaun/unit-all-who','#b/arbaun/unit-u2-match','#b/arbaun/unit-u2-essay','#b/arbaun/bank','#b/arbaun/mock','#b/arbaun/about']
    for r in routes:
        pg.goto(B+r); pg.wait_for_timeout(700)
        t=pg.inner_text('main')
        bad=[w for w in ['undefined','NaN','null'] if w in t]
        print(r or 'ROOT', len(t), pg.evaluate('location.hash'), bad)
        name=(r.split('/')[-1] or 'root')
        pg.screenshot(path=W+'s_'+name+'.png', full_page=False)
    pg.goto(B+'#b/arbaun/unit-u2-essay'); pg.wait_for_timeout(500); pg.fill('#estxt','تجربة'); pg.click('button:has-text("أظهر نموذج الإجابة")'); pg.wait_for_timeout(400)
    pg.screenshot(path=W+'s_essay_shown.png', full_page=True)
    pg.goto(B+'#b/arbaun/summary'); pg.wait_for_timeout(600); pg.screenshot(path=W+'s_summary_full.png', full_page=True)
    ph=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2); ph.on('pageerror',lambda e:errs.append(str(e)))
    ph.goto(B+'#b/arbaun/course'); ph.wait_for_timeout(900); ph.screenshot(path=W+'p_course.png')
    ph.goto(B+'#b/arbaun/unit-all-who'); ph.wait_for_timeout(700); ph.screenshot(path=W+'p_who.png')
    print('phone sw', ph.evaluate('document.documentElement.scrollWidth'))
    print('ERR', errs); b.close()
