from playwright.sync_api import sync_playwright
W='/tmp/claude-0/-home-user--/4d62c8fe-5f8c-5465-a753-1fddcc55849f/scratchpad/fiqh/'
B='http://127.0.0.1:8080/'
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    pg=b.new_page(viewport={'width':1280,'height':900}); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(B+'#b/arbaun/course'); pg.wait_for_timeout(900); pg.screenshot(path=W+'f_course.png', full_page=True)
    pg.goto(B+'#b/arbaun/unit-u7-match'); pg.wait_for_timeout(600); pg.screenshot(path=W+'f_match.png')
    pg.evaluate("document.documentElement.setAttribute('data-night-mode','true')"); pg.goto(B+'#b/arbaun/summary'); pg.wait_for_timeout(700); pg.screenshot(path=W+'f_summary_night.png')
    ph=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2); ph.on('pageerror',lambda e:errs.append(str(e)))
    for r in ['unit-u4-who','unit-u8-essay','summary']:
        ph.goto(B+'#b/arbaun/'+r); ph.wait_for_timeout(800); ph.screenshot(path=W+'f_p_'+r+'.png')
        print(r,'sw',ph.evaluate('document.documentElement.scrollWidth'))
    print('ERR',errs); b.close()
