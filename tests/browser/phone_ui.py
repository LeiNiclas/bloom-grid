"""Compact controls on phones."""
from config import APP
import helpers  # noqa: F401
from playwright.sync_api import sync_playwright
u=APP
fails=[]; errs=[]
def check(n,c,d=''):
    print(('PASS ' if c else 'FAIL ')+n, '' if c else d)
    if not c: fails.append(n)
with sync_playwright() as p:
    b=p.chromium.launch()
    for vw,vh in [(390,760),(320,568),(844,390)]:
        c=b.new_context(viewport={'width':vw,'height':vh},has_touch=True,is_mobile=True,device_scale_factor=2); m=c.new_page(); m.on('pageerror',lambda e: errs.append(str(e))); m.goto(u); m.wait_for_timeout(350)
        e=m.evaluate; tag=f'{vw}x{vh}'
        n=lambda: e('Object.keys(arr().cells).length')
        inside=lambda s: e(f"(()=>{{const r=document.querySelector('{s}').getBoundingClientRect();return r.width>0&&r.left>=-.5&&r.top>=-.5&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5}})()")
        no_over=lambda: e(f"document.documentElement.scrollWidth<={vw} && document.documentElement.scrollHeight<={vh}")
        shown=e("[...document.querySelectorAll('header button, header select, #toolbar button')].filter(x=>x.checkVisibility()).length")
        check(tag+' few controls', shown<=8, shown)
        check(tag+' tools folded', not m.locator('#tools').is_visible() and no_over())
        for tool in ['inspect','move','erase','shape','ground','area','plant','paint']:
            m.tap('#toolBtn'); ok=inside('#tools'); m.tap(f'button[data-tool={tool}]')
            if not (ok and e('ui.tool')==tool and not m.locator('#tools').is_visible()): check(tag+' pick '+tool, False, (ok, e('ui.tool')))
        check(tag+' every tool reachable', True)
        m.tap('#toolBtn'); box=m.locator('#grid').bounding_box(); before=n()
        m.touchscreen.tap(box['x']+30, box['y']+30); m.wait_for_timeout(150)
        check(tag+' tap outside tool menu only closes it', not m.locator('#tools').is_visible() and n()==before, n())
        m.touchscreen.tap(box['x']+30, box['y']+30); m.wait_for_timeout(150); check(tag+' next tap paints', n()==before+1, n())
        m.tap('#toolBtn'); m.tap('button[data-tool=shape]'); m.tap('#shapeOptions label:has(#shapeSquare)'); check(tag+' 1:1 chip', e('ui.shape.square') is True)
        check(tag+' options on screen', inside('#toolOptions') and no_over())
        e("ui.area={x:1,y:1,w:3,h:3}; renderAll()"); m.tap('#toolBtn'); m.tap('button[data-tool=area]'); m.wait_for_timeout(150)
        check(tag+' area bar fits', m.locator('#areaBar').is_visible() and inside('#areaBar') and no_over()); m.screenshot(path=f'v4_area_{vw}.png')
        e("ui.area=null; renderAll()")
        m.tap('#menuBtn'); check(tag+' garden menu', all(m.locator(s).is_visible() for s in ['#arrNew','#resize','#showPairs','#clear','#exportPng','#zoomFit']))
        m.tap('#zoomFit'); check(tag+' fit closes menu', not m.locator('#menu.open').is_visible())
        m.tap('#panelBtn'); m.tap('[data-panel=gradient]'); m.tap('#pickFlowers')
        check(tag+' tick mode opens atlas', m.locator('#left').is_visible() and m.locator('.flower input').first.is_visible())
        m.locator('.flower input').first.tap(); m.locator('.flower input').nth(1).tap()
        m.tap('#pickDone'); vis=e("[...document.querySelectorAll('.flower input')].filter(x=>x.checkVisibility()).length"); check(tag+' done keeps only ticked boxes', vis==2, vis)
        m.screenshot(path=f'v4_atlas_{vw}.png')
        m.tap('#atlasMenu .drop-btn'); check(tag+' atlas menu on screen', inside('#atlasMenu .drop-panel')); m.tap('#pickToggle'); check(tag+' tick mode from menu', m.locator('#pickBar').is_visible()); m.tap('#pickDone')
        o=e('owned.size'); m.locator('.flower .own').first.tap(); check(tag+' round owned toggle', e('owned.size')==o+1)
        m.locator('#left .sheet-close').tap(); m.tap('#panelBtn'); check(tag+' panel remembers tab', m.locator('#gradientPanel').is_visible())
        check(tag+' preview after ticking', m.locator('#preview .chip').count()>=1, m.locator('#preview .chip').count()); m.locator('#right .sheet-close').tap()
        check(tag+' no overflow at end', no_over())
    pg=b.new_context(viewport={'width':1440,'height':900}).new_page(); pg.on('pageerror',lambda e: errs.append(str(e))); pg.goto(u); pg.wait_for_timeout(300)
    pg.click('button[data-tool=move]'); pg.hover('button[data-tool=move]'); pg.wait_for_timeout(200)
    bg=pg.evaluate("getComputedStyle(document.querySelector('[data-tool=move]')).backgroundColor"); check('active tool keeps accent on hover', bg=='rgb(143, 209, 138)', bg)
    pg.click('[data-panel=breeding]'); pg.hover('[data-panel=breeding]'); bg=pg.evaluate("getComputedStyle(document.querySelector('[data-panel=breeding]')).backgroundColor"); check('active tab stays neutral', bg=='rgb(34, 38, 43)', bg)
    pg.mouse.move(700,400); pg.keyboard.press('b'); pg.wait_for_timeout(500)
    check('no stuck tooltip', pg.evaluate("[...document.querySelectorAll('#tools button')].every(x=>getComputedStyle(x,'::after').visibility==='hidden')"))
    b0=pg.locator('#grid').bounding_box(); d=pg.locator('#toolbar').bounding_box(); check('grid starts above the dock', b0['y']+b0['height']<=d['y'], (b0,d))
    pg.click('#detail summary') if pg.locator('#detail summary').count() else None
    pg.screenshot(path='v4_desk.png')
    print('errors',errs,'\nfails',fails)
