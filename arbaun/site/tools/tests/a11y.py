import asyncio, json, collections
from playwright.async_api import async_playwright
B='http://127.0.0.1:8080/'
AXE=open('/home/claude/tools-a11y/node_modules/axe-core/axe.min.js').read()
ROUTES=['#b/madkhal/course','#b/madkhal/unit-u6-compare','#b/madkhal/unit-u3-maps','#welcome','#library','#b/zahrani/course','#b/tadris/course','#b/tadris/unit-u7-compare','#b/tadris/unit-u4-maps','#b/tadris/about','#b/qiyada/course','#b/qiyada/unit-u2-compare','#b/qiyada/unit-u4-maps','#b/qiyada/unit-u8-practice','#b/qiyada/about','#b/taqniyat/course','#b/taqniyat/unit-u3-compare','#b/taqniyat/unit-u5-practice','#b/taqniyat/about','#b/manahij/course','#b/manahij/unit-u3-compare','#b/manahij/unit-u5-practice','#b/manahij/about','#course','#about','#bank','#mock','#figures','#unit-u4-home','#unit-u4-practice','#unit-u4-exam','#unit-u4-maps','#unit-u4-compare','#unit-u4-figures','#unit-u4-summary','#unit-all-maps']
async def run(night):
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':900})
        await pg.goto(B+'#course'); await pg.evaluate(f"localStorage.clear();localStorage.setItem('masar-tarbawi:v1:night','{str(night).lower()}');localStorage.setItem('masar-tarbawi:v1:qver','2')"); 
        agg=collections.defaultdict(lambda: {'n':0,'routes':set(),'ex':[] ,'impact':''})
        for r in ROUTES+['#unit-u4-practice:checked','#unit-u2-exam:running']:
            route,_,state=r.partition(':')
            await pg.goto(B+route); await pg.wait_for_timeout(350)
            if state=='checked':
                await pg.locator('.quiz-option').nth(0).click(); await pg.click('#checkBtn'); await pg.wait_for_timeout(200)
            if state=='running':
                await pg.click('text=ابدأ الاختبار'); await pg.wait_for_timeout(300)
            await pg.add_script_tag(content=AXE)
            res=await pg.evaluate("axe.run(document,{resultTypes:['violations']}).then(r=>r.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.slice(0,3).map(n=>({t:n.target.join(' '),s:(n.failureSummary||'').slice(0,160),h:n.html.slice(0,120)})),count:v.nodes.length})))")
            for v in res:
                a=agg[v['id']]; a['n']+=v['count']; a['routes'].add(r); a['impact']=v['impact']; a['help']=v['help']
                if len(a['ex'])<3: a['ex']+=v['nodes'][:1]
        print('== night' if night else '== day')
        for k,v in sorted(agg.items(),key=lambda x:-x[1]['n']):
            print(f"{k} [{v['impact']}] x{v['n']} in {len(v['routes'])} routes: {v['help']}")
            for e in v['ex']: print('    ',e['t'][:70],'|',e['h'][:100].replace('\n',' '),'|',e['s'][:150].replace('\n',' '))
        await b.close()
asyncio.run(run(False)); asyncio.run(run(True))
