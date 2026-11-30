"""القوائم المنسدلة تُعلِّم آخر خيار فتحه الطالب فيها: في القائمة الأصلية وفي القائمة المخصصة، وتبقى بعد إعادة التحميل، ولكل قائمة ذاكرتها."""
from playwright.sync_api import sync_playwright
import os
B = 'http://127.0.0.1:8080/'; SHOT = os.environ.get('SHOT_DIR'); fails = []
def ok(c, m):
    print(('PASS ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
MARK = '●'
with sync_playwright() as p:
    br = p.chromium.launch(); pg = br.new_page(viewport={'width': 1280, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(B + '#b/harthi/unit-all-maps'); pg.wait_for_timeout(400)
    sel = 'select[aria-label="اختر محور الخريطة"]'
    ok(pg.locator(sel + ' option:has-text("%s")' % MARK).count() == 0, 'nothing marked before any choice')
    pg.select_option(sel, '3'); pg.wait_for_timeout(400)
    marked = pg.locator(sel + ' option:has-text("%s")' % MARK)
    ok(marked.count() == 1 and marked.inner_text().startswith('● '), 'chosen topic is marked with a dot')
    ok(marked.get_attribute('value') == '3', 'marked option is the chosen one')
    pg.reload(); pg.wait_for_timeout(400)
    ok(pg.locator(sel + ' option:has-text("%s")' % MARK).get_attribute('value') == '3', 'mark survives reload')
    # القائمة المخصصة تعرض النص نفسه
    btn = pg.locator(sel).locator('xpath=..').locator('button').first
    if btn.count():
        btn.click(); pg.wait_for_timeout(200)
        items = pg.locator('li[role="option"]:has-text("%s")' % MARK).all_inner_texts()
        ok(len(items) == 1 and items[0].startswith('● '), 'custom listbox shows the same mark: %s' % items[:1])
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
    if SHOT: pg.screenshot(path=SHOT + '/recent_mark.png')
    # شريط الوحدة له علامة مستقلة
    pg.select_option('#scopeSel', 'u5'); pg.wait_for_timeout(400)
    ok(pg.locator('#scopeSel option:has-text("%s")' % MARK).count() == 1 and pg.locator('#scopeSel option:has-text("%s")' % MARK).get_attribute('value') == 'u5', 'scope bar marks the current unit')
    # قائمة أخرى (المقارنات) لها ذاكرتها الخاصة: لا علامة قبل أن تُفتح
    pg.goto(B + '#b/harthi/unit-all-compare'); pg.wait_for_timeout(400)
    ok(pg.locator('select[aria-label="اختر المقارنة"] option:has-text("%s")' % MARK).count() == 0, 'comparison list starts unmarked')
    pg.select_option('select[aria-label="اختر المقارنة"]', index=2); pg.wait_for_timeout(400)
    ok(pg.locator('select[aria-label="اختر المقارنة"] option:has-text("%s")' % MARK).count() == 1, 'comparison list marks its own choice')
    ok(not errs, 'no page errors: %s' % errs[:2])
    print('ERR', errs); print('FAILS', len(fails))
