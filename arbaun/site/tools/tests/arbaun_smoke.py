"""اختبار شامل لموقع الأربعون الأصولية: كل وحدة وكل تبويب، والإجابة عن سؤال، والمقالي، والتلخيص.
الاستعمال (من مجلد site): python3 tools/run_routed.py . tools/tests/arbaun_smoke.py"""
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8080/'
fails=[]
def ok(c,m):
    if not c: fails.append(m); print('FAIL',m)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':900}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(B); pg.wait_for_timeout(800)
    ok('#b/arbaun/course' in pg.url,'root opens course')
    units=['u%d'%i for i in range(1,9)]+['all']
    for u in units:
        for t in ['home','practice','who','order','match','essay','exam']:
            pg.goto(B+f'#b/arbaun/unit-{u}-{t}'); pg.wait_for_timeout(150)
            txt=pg.inner_text('main')
            ok(len(txt)>200, f'short {u}-{t}')
            ok(not any(w in txt for w in ['undefined','NaN','null']), f'bad text {u}-{t}')
    for r in ['course','bank','mock','summary','about']:
        pg.goto(B+'#b/arbaun/'+r); pg.wait_for_timeout(300); txt=pg.inner_text('main')
        ok(len(txt)>300 and 'undefined' not in txt, 'page '+r)
    pg.goto(B+'#b/arbaun/summary'); pg.wait_for_timeout(400)
    ok(pg.locator('.rule-card').count()==29, 'summary cards %d'%pg.locator('.rule-card').count())
    # إجابة سؤال
    pg.goto(B+'#b/arbaun/unit-u3-practice'); pg.wait_for_timeout(300)
    pg.locator('#qcard label').first.click(); pg.wait_for_timeout(100)
    pg.locator('button:has-text("تحقق من الإجابة")').click(); pg.wait_for_timeout(200)
    ok(pg.locator('.quiz-feedback').count()>=1, 'feedback shown')
    # من قال
    pg.goto(B+'#b/arbaun/unit-u7-who'); pg.wait_for_timeout(300)
    ok('من القائل' in pg.inner_text('main') or 'من ذهب' in pg.inner_text('main'), 'who prompt')
    # المقالي
    pg.goto(B+'#b/arbaun/unit-u5-essay'); pg.wait_for_timeout(300)
    pg.fill('#estxt','جوابي'); pg.locator('button:has-text("أظهر نموذج الإجابة")').click(); pg.wait_for_timeout(200)
    ok(pg.locator('.es-model').count()==1 and pg.input_value('#estxt')=='جوابي', 'essay reveal keeps text')
    pg.locator('.es-model button:has-text("أصبت جزئيًّا")').click(); pg.wait_for_timeout(200)
    ok('قيّمت ١ من' in pg.inner_text('main'), 'essay rating counted')
    # الاختبار الشامل
    pg.goto(B+'#b/arbaun/mock'); pg.wait_for_timeout(300)
    ok(pg.locator('button:has-text("ابدأ")').count()>=1, 'mock start button')
    print('ERR',errs); print('FAILS',len(fails)); b.close()
