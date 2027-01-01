"""The breeding tab."""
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
    for name,kw in [('desk',dict(viewport={'width':1440,'height':900})),('ph',dict(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True,is_mobile=True)),('small',dict(viewport={'width':320,'height':568},has_touch=True,is_mobile=True))]:
        c=b.new_context(**kw); pg=c.new_page(); pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and errs.append(m.text)); pg.goto(u); pg.wait_for_timeout(300); ev=pg.evaluate
        phone=name!='desk'
        (pg.click('#panelBtn') if phone else None); pg.click('[data-panel=breeding]'); pg.wait_for_timeout(300)
        check(name+' 52 crosses', pg.locator('.cross').count()==52, pg.locator('.cross').count())
        pg.screenshot(path=f'b_{name}.png')
        pg.click('[data-breed=ready]'); check(name+' nothing ready at start', pg.locator('.cross').count()==0)
        ev("setOwned(['white-bellflower','yellow-bellflower','teal-bellflower'], true)"); pg.wait_for_timeout(100)
        check(name+' two ready', pg.locator('.cross').count()==2, pg.locator('.cross .status').all_inner_texts())
        pg.click('.cross[data-child=coral-bellflower] .own'); pg.wait_for_timeout(100)
        ready=ev("[...document.querySelectorAll('.cross')].map(n=>n.dataset.child)")
        check(name+' owning coral unlocks rose pink', ready==['sky-blue-bellflower','rose-pink-bellflower'], ready)
        pg.click('[data-breed=all]'); pg.select_option('#breedSpecies','Bellflower')
        pg.click('.cross[data-child=starlace-bellflower] summary'); pg.wait_for_timeout(100)
        steps=pg.locator('.cross[data-child=starlace-bellflower] li').first.locator('..').all_inner_texts()
        check(name+' path shown', 'Rose Pink' in steps[0], steps)
        pg.screenshot(path=f'b_{name}_path.png')
        check(name+' no horizontal overflow', ev("document.documentElement.scrollWidth<=innerWidth && [document.getElementById('right')].every(n=>n.scrollWidth<=n.clientWidth)"))
        # place a pair without losing the clipboard
        ev("ui.clip={w:1,h:1,cells:{'0,0':'white-lily'},paths:[],water:[]}")
        pg.click('.cross[data-child=sky-blue-bellflower] button:has-text("Place pair")'); pg.wait_for_timeout(300)
        check(name+' placing mode', ev("ui.pasting") and 'Yellow + Teal' in pg.inner_text('#pasteBar'), pg.inner_text('#pasteBar'))
        if phone: check(name+' sheet closed', not ev("document.getElementById('right').classList.contains('open')"))
        bx=pg.locator('#grid').bounding_box(); s=ev('ui.cell')
        at=(bx['x']+18+2*s+s/2, bx['y']+18+3*s+s/2)
        (pg.touchscreen.tap if phone else pg.mouse.click)(*at); pg.wait_for_timeout(200)
        check(name+' pair placed', ev("arr().cells['2,3']=='yellow-bellflower' && arr().cells['3,3']=='teal-bellflower'"), ev("arr().cells"))
        pg.click('#turnR'); check(name+' rotate keeps label', 'Yellow + Teal' in pg.inner_text('#pasteBar') and ev("ui.stamp.h")==2)
        pg.screenshot(path=f'b_{name}_placed.png')
        pg.click('#pasteDone'); check(name+' clipboard untouched', ev("ui.clip.cells['0,0']")=='white-lily' and ev("ui.clip.w")==1)
        if not phone:
            pg.reload(); pg.wait_for_timeout(300); check('tab remembered', pg.is_visible('#breedPanel'))
    print('errors', errs, 'fails', fails)
