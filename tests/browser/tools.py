"""Brush sizes, shapes, rarity, planting list, breeding chain."""
from config import APP
from playwright.sync_api import sync_playwright
import helpers
u=APP
fails=[]; errs=[]
def check(n,c,d=''):
    print(('PASS ' if c else 'FAIL ')+n, '' if c else d)
    if not c: fails.append(n)

with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_context(viewport={'width':1440,'height':900}).new_page(); pg.on('pageerror',lambda e: errs.append(str(e))); pg.goto(u); pg.wait_for_timeout(300)
    ev=pg.evaluate
    def cell(x,y):
        ev("document.getElementById('stage').scrollTo(0,0)")
        bx=pg.locator('#grid').bounding_box(); s=ev('ui.cell')
        return bx['x']+18+x*s+s/2, bx['y']+18+y*s+s/2
    def drag(a,b_,shift=False):
        x0,y0=cell(*a); x1,y1=cell(*b_)
        if shift: pg.keyboard.down('Shift')
        pg.mouse.move(x0,y0); pg.mouse.down(); pg.mouse.move(x1,y1,steps=6); pg.mouse.up()
        if shift: pg.keyboard.up('Shift')
        pg.wait_for_timeout(80)
    n=lambda: ev('Object.keys(arr().cells).length')
    reset=lambda: ev("arr().cells={};arr().paths=[];arr().planted={};arr().w=16;arr().h=12;renderAll()")

    check('no hide buttons', pg.locator('.side-close').count()==0 and pg.get_by_text('Hide',exact=True).count()==0)
    t=pg.locator('.side-toggle[data-side=right]')
    check('panel button renamed', t.inner_text().strip()=='Gradient & Breeding', t.inner_text())
    t.click(); check('button closes panel', not pg.is_visible('#right')); t.click(); check('button reopens panel', pg.is_visible('#right'))

    # rarity
    check('atlas rows have frames and tags', ev("[...document.querySelectorAll('#left .gem')].length")>=93 and pg.locator('#left .tag').count()>=93, (pg.locator('#left .gem').count(), pg.locator('#left .tag').count()))
    check('brush chip label and icon', ev("!!document.querySelector('#brushChip .gem img') && document.querySelector('#brushChip .label').textContent.length>3"))
    pg.screenshot(path='v_start.png')

    # brush sizes
    reset(); pg.click('button[data-tool=paint]'); pg.click('[data-size="3"]'); pg.mouse.click(*cell(5,5)); pg.wait_for_timeout(80)
    check('paint 3x3', n()==9, n())
    pg.click('[data-size="2"]'); pg.mouse.click(*cell(0,0)); pg.wait_for_timeout(80); check('paint 2x2', n()==13, n())
    pg.click('button[data-tool=erase]'); check('erase keeps own size', ev('ui.size.erase')==1)
    pg.click('[data-size="3"]'); pg.mouse.click(*cell(5,5)); pg.wait_for_timeout(80); check('erase 3x3', n()==4, n())
    pg.keyboard.press('Control+z'); check('undo restores block', n()==13, n())
    reset(); pg.click('button[data-tool=paint]'); pg.click('[data-size="3"]'); drag((2,2),(9,2)); check('stroke 3 wide', n()==30, n())
    x,y=cell(12,8); pg.mouse.move(x,y); pg.wait_for_timeout(80); pg.screenshot(path='v_brush.png')
    pg.click('[data-size="1"]')

    # shapes
    reset(); pg.keyboard.press('s'); check('s selects shape', ev('ui.tool')=='shape' and pg.is_visible('#shapeOptions') and not pg.is_visible('#sizeOptions'))
    drag((1,1),(5,4)); check('filled rect', n()==20, n())
    reset(); pg.click('[data-fill=outline]'); drag((5,4),(1,1)); check('outline rect reverse drag', n()==14, n())
    reset(); pg.select_option('#shapeWidth','2'); drag((0,0),(5,5)); check('border 2', n()==32, n())
    pg.select_option('#shapeWidth','1')
    reset(); pg.click('[data-shape=ellipse]'); pg.click('[data-fill=filled]'); drag((0,0),(8,8)); check('ellipse filled', 55<n()<75, n())
    ne=n(); reset(); pg.click('[data-fill=outline]'); drag((0,0),(8,8)); check('ellipse outline', 0<n()<ne/1.5, n())
    reset(); pg.click('[data-shape=triangle]'); pg.click('[data-fill=filled]')
    for d in ['up','down','left','right']:
        reset(); pg.select_option('#shapeDir',d); drag((1,1),(9,9))
        keys=[tuple(map(int,k.split(','))) for k in ev('Object.keys(arr().cells)')]
        lines=lambda i,v: sum(1 for k in keys if k[i]==v)
        ok={'up':lines(1,9)>lines(1,1),'down':lines(1,1)>lines(1,9),'left':lines(0,9)>lines(0,1),'right':lines(0,1)>lines(0,9)}[d]
        check('triangle '+d, ok and len(keys)>30, len(keys))
    reset(); pg.click('[data-shape=rect]'); drag((0,0),(6,2),shift=True); check('shift makes square', n()==49, n())
    reset(); pg.check('#shapeSquare'); drag((0,0),(3,1)); check('1:1 box', n()==16, n()); pg.uncheck('#shapeSquare')
    reset(); pg.click('[data-shape=triangle]'); pg.click('[data-fill=outline]'); pg.select_option('#shapeDir','up')
    x0,y0=cell(2,1); x1,y1=cell(12,10); pg.mouse.move(x0,y0); pg.mouse.down(); pg.mouse.move(x1,y1,steps=6); pg.wait_for_timeout(100)
    check('preview before release', n()==0); pg.screenshot(path='v_shape.png'); pg.mouse.up(); check('commit on release', n()>10, n())
    pg.keyboard.press('Control+z'); check('shape is one undo step', n()==0, n())

    # plant panel
    reset(); ev("Object.assign(arr().cells,{'0,0':'alpenglow-moss-rose','1,0':'alpenglow-moss-rose','2,0':'red-amaryllis'});renderAll()")
    check('no list outside plant mode', not pg.is_visible('#plantPanel'))
    pg.click('button[data-tool=plant]'); check('list shown in plant mode', pg.is_visible('#plantRows'))
    check('list content', pg.locator('#plantRows .left-row').count()==2 and '3' in pg.inner_text('#plantToggle'), pg.inner_text('#plantPanel'))
    pg.mouse.click(*cell(0,0)); pg.wait_for_timeout(80); check('list updates', '2' in pg.inner_text('#plantToggle'), pg.inner_text('#plantToggle'))
    a=pg.locator('#plantPanel').bounding_box(); sb=pg.locator('#stage').bounding_box()
    check('list beside grid', a['x']>=sb['x']+sb['width']-.5, (a, sb))
    pg.screenshot(path='v_plant.png')
    pg.click('#plantRows .left-row >> nth=0'); check('row highlights', ev('ui.highlight') is not None)
    pg.click('#plantToggle'); check('list folds', not pg.is_visible('#plantRows')); pg.click('#plantToggle')

    # inspect chain
    ev('ui.highlight=null'); pg.click('button[data-tool=inspect]'); pg.mouse.click(*cell(1,0)); pg.wait_for_timeout(150)
    ins=pg.locator('#inspectCard .chain:visible')
    check('inspect shows full chain', ins.count()>=1 and ins.first.locator('li').count()>=3, ins.count())
    txt=ins.first.inner_text() if ins.count() else ''
    check('chain text', 'How to breed it' in txt and 'Start with' not in txt, txt[:200])
    pg.screenshot(path='v_inspect.png')
    pg.mouse.click(*cell(2,0)); pg.wait_for_timeout(150); pg.screenshot(path='v_inspect_base.png')

    pg.click('[data-panel=info]'); pg.screenshot(path='v_info.png')
    requests=[]; seen=lambda r: None if r.url.startswith(('data:','blob:')) else requests.append(r.url); pg.on('request',seen)
    pg.click('#mainMenu .drop-btn'); pg.click('#resourcesBtn'); pg.evaluate("document.querySelectorAll('#resources details').forEach(d=>d.open=true)"); pg.wait_for_timeout(300)
    about=pg.inner_text('#resources'); check('licence shown', 'MIT' in about and 'unofficial' in about.lower()); pg.screenshot(path='v_resources.png')
    check('resources cause no network requests', not requests, requests); pg.remove_listener('request',seen); pg.click('#resources form button')
    pg.click('[data-panel=breeding]'); pg.screenshot(path='v_breed.png')

    for vw,vh in [(390,760),(320,568),(844,390)]:
        c=b.new_context(viewport={'width':vw,'height':vh},has_touch=True,is_mobile=True,device_scale_factor=2); m=c.new_page(); m.on('pageerror',lambda e: errs.append(str(e))); m.goto(u); m.wait_for_timeout(350)
        e=m.evaluate; tag=f'{vw}x{vh}'; cdp=c.new_cdp_session(m)
        def fits(label):
            r=e(f"[document.documentElement.scrollWidth, document.documentElement.scrollHeight, document.getElementById('stage').clientHeight]")
            check(f'{tag} {label}: no overflow, grid visible', r[0]<=vw and r[1]<=vh and r[2]>=(110 if vh<600 else 220), r)
        def pt(x,y):
            bx=m.locator('#grid').bounding_box(); s=e('ui.cell'); return bx['x']+18+x*s+s/2, bx['y']+18+y*s+s/2
        def swipe(a,b_):
            x0,y0=pt(*a); x1,y1=pt(*b_)
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x0,'y':y0}]})
            for i in range(1,9): cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x0+(x1-x0)*i/8,'y':y0+(y1-y0)*i/8}]})
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); m.wait_for_timeout(450)
        small=lambda: e("[...document.querySelectorAll('#toolBtn, #toolOptions button, #toolOptions select')].filter(n=>n.offsetParent).filter(n=>{const r=n.getBoundingClientRect();return r.height<34||r.right>innerWidth+.5||n.scrollWidth>n.clientWidth+1}).map(n=>n.id||n.textContent)")
        fits('start'); m.screenshot(path=f'v_m_{vw}.png')
        m.tap('button[data-tool=paint]'); fits('paint'); check(tag+' paint controls ok', not small(), small())
        m.tap('[data-size="3"]'); m.touchscreen.tap(*pt(3,3)); m.wait_for_timeout(120); check(tag+' touch 3x3', e('Object.keys(arr().cells).length') in (4,6,9), e('Object.keys(arr().cells).length'))
        e("arr().cells={};renderAll()")
        m.tap('button[data-tool=shape]'); m.tap('[data-shape=triangle]'); m.tap('[data-fill=outline]'); m.wait_for_timeout(150)
        fits('shape'); check(tag+' shape controls ok', not small(), small()); m.screenshot(path=f'v_mshape_{vw}.png')
        swipe((0,0),(3,2)); check(tag+' touch drag draws shape', e('Object.keys(arr().cells).length')>3, e('arr().cells'))
        m.tap('button[data-tool=plant]'); m.wait_for_timeout(150); fits('plant'); check(tag+' list folded by default', not m.locator('#plantRows').is_visible())
        m.screenshot(path=f'v_mplant_{vw}.png'); m.tap('#plantToggle'); m.wait_for_timeout(100)
        r=e("(()=>{const a=document.getElementById('plantPanel').getBoundingClientRect(),s=document.getElementById('stageBox').getBoundingClientRect();return [a.right<=s.right+.5,a.bottom<=s.bottom+.5,a.width/s.width]})()")
        check(tag+' list inside stage', r[0] and r[1] and r[2]<.75, r); m.screenshot(path=f'v_mlist_{vw}.png')
        e("arr().cells={'0,0':'alpenglow-moss-rose'};renderAll()"); m.tap('button[data-tool=inspect]'); x,y=pt(0,0); m.touchscreen.tap(x,y); m.wait_for_timeout(300)
        check(tag+' inspect chain', m.locator('#inspectCard .chain:visible').count()>=1); fits('inspect'); m.screenshot(path=f'v_minspect_{vw}.png')
    print('errors',errs,'\nfails',fails)
