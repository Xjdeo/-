"""سلّم المراحل، ورقم الوحدة ولونها، وقائمة الوحدات، وطي خلاصة المقرر."""
import sys, json, subprocess, os
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8080/'; fails = 0
def ok(c, m):
    global fails
    print(('ok   ' if c else 'FAIL ') + m); fails += 0 if c else 1
BOOKS = {'harthi': 8, 'irshad': 5, 'manahij': 5, 'muqaddima': 2, 'qiyada': 10, 'qiyas': 4, 'ruhayli': 1, 'tadris': 12, 'taqniyat': 1, 'usul': 1, 'zahrani': 1, 'madkhal': 0}
CONTRAST = """()=>{const L=c=>{const v=c.match(/[\\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
 return Math.min(...[...document.querySelectorAll('.un,.lad-n')].map(e=>{const s=getComputedStyle(e);const a=L(s.color),b=L(s.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}))}"""
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 1280, 'height': 900}); pg = c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    for bk, n in BOOKS.items():
        pg.goto(B + f'#b/{bk}/unit-all-summary'); pg.wait_for_selector('details.sum-unit')
        ok(pg.locator('details.sum-unit[open]').count() == 0, bk + ': all units folded at first')
        pg.click('.sum-all'); pg.wait_for_timeout(200)
        ok(pg.locator('details.sum-unit:not([open])').count() == 0 and pg.inner_text('.sum-all') == 'اطوِ الكل', bk + ': open all')
        got = pg.locator('.lad').count(); ok(got == n, f'{bk}: ladders {got} (want {n})')
        ok(pg.evaluate("[...document.querySelectorAll('.lad')].every(l=>l.querySelectorAll('.lad-step').length>=3)"), bk + ': every ladder has three steps or more')
        r = pg.evaluate(CONTRAST); ok(r >= 4.5, f'{bk}: number contrast {r:.2f}')
        ok(pg.evaluate("(()=>{const a=[...document.querySelectorAll('.sum-go .un')].map(e=>getComputedStyle(e).backgroundColor);return new Set(a).size===a.length})()"), bk + ': each unit has its own shade')
    h = pg.locator('nav.sum-nav').bounding_box()['height']; ok(h < 80, f'jump bar on one line ({h:.0f}px)')
    pg.goto(B + '#b/harthi/unit-all-summary'); pg.wait_for_timeout(300)
    ok(pg.locator('.lad-pyr').count() == 1, 'the drawn pyramid is the only pyramid')
    ys = pg.evaluate("[...document.querySelectorAll('.lad-pyr .lad-step')].map(e=>e.getBoundingClientRect().top)"); ok(ys == sorted(ys, reverse=True), 'pyramid base is at the bottom')
    pg.click('.sum-all'); pg.click('.sum-go button >> nth=4'); pg.wait_for_timeout(700)
    ok(pg.evaluate("[...document.querySelectorAll('details.sum-unit[open]')].map(e=>e.id).join()") == 'sum-u5', 'jump opens its unit')
    pg.reload(); pg.wait_for_selector('details.sum-unit'); ok(pg.locator('details.sum-unit[open]').count() == 1, 'open unit is remembered')
    pg.evaluate("dispatchEvent(new Event('beforeprint'))"); ok(pg.locator('details.sum-unit:not([open])').count() == 0, 'all units open for printing')
    pg.evaluate("dispatchEvent(new Event('afterprint'))"); pg.wait_for_timeout(250); ok(pg.locator('details.sum-unit[open]').count() == 1, 'folding restored after printing')
    # قائمة الوحدات
    pg.click('#scopeBtn'); ok(pg.locator('.lb-units [role=option]').count() == 8 and pg.locator('.lb-units [role=option] .un').count() == 8, 'unit list: numbered options')
    ok(pg.locator('.lb-units .is-current').count() == 1, 'one selected option'); pg.keyboard.press('ArrowDown'); pg.keyboard.press('ArrowDown'); pg.keyboard.press('Enter'); pg.wait_for_timeout(400)
    ok('unit-u2-summary' in pg.url and pg.evaluate('document.activeElement.id') == 'scopeBtn', 'keyboard choice moves to unit 2 and keeps focus')
    ok(pg.locator('#scopeBtn .un').inner_text() == '٢' and 'الوحدة الثانية' in pg.get_attribute('#scopeBtn', 'aria-label'), 'button shows the number and names the unit')
    pg.click('#scopeBtn'); pg.keyboard.press('End'); pg.wait_for_timeout(50); ok(pg.evaluate("document.activeElement.dataset.value") == 'u7', 'End goes to the last unit')
    pg.keyboard.press('Tab'); pg.wait_for_timeout(50); ok(pg.locator('.lb-units .lb-list').is_hidden(), 'leaving with Tab closes the list')
    pg.evaluate("document.documentElement.setAttribute('data-night-mode','true')"); pg.evaluate("dispatchEvent(new Event('beforeprint'))"); ok(pg.evaluate("document.documentElement.getAttribute('data-night-mode')") is None, 'printing uses the day colours')
    pg.evaluate("dispatchEvent(new Event('afterprint'))"); ok(pg.evaluate("document.documentElement.getAttribute('data-night-mode')") == 'true', 'night mode back after printing')
    m = b.new_context(viewport={'width': 360, 'height': 740}).new_page()
    for r in ('harthi/unit-all-summary', 'qiyada/unit-all-summary', 'tadris/unit-u4-summary', 'irshad/unit-u2-summary'):
        m.goto(B + '#b/' + r); m.wait_for_timeout(400)
        if m.locator('.sum-all').count(): m.click('.sum-all')
        ok(m.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'phone, no sideways scroll: ' + r)
        m.click('#scopeBtn'); x = m.locator('.lb-units .lb-list').bounding_box(); ok(x['x'] >= 0 and x['x'] + x['width'] <= 360 and m.locator('#scopeBtn .un').is_visible(), 'phone, unit list inside the screen: ' + r); m.keyboard.press('Escape')
    ok(not errs, 'no page errors ' + '; '.join(errs[:2])); b.close()
print('fails', fails); sys.exit(1 if fails else 0)
