"""Desktop layout, sidebars and menus."""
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
    c=b.new_context(viewport={'width':1440,'height':900}); pg=c.new_page(); pg.on('pageerror',lambda e: errs.append(str(e))); pg.goto(u); pg.wait_for_timeout(300)
    ev=pg.evaluate
    W=lambda s: ev(f"document.querySelector('{s}').getBoundingClientRect().width")
    w0=W('#stage')
    pg.keyboard.press('['); pg.wait_for_timeout(100); check('[ hides atlas, grid grows', W('#stage')>=w0+270, (w0,W('#stage')))
    pg.keyboard.press(']'); pg.wait_for_timeout(100); check('] hides panel', W('#stage')>=1430, W('#stage'))
    pg.reload(); pg.wait_for_timeout(300); check('choice survives reload', W('#stage')>=1430)
    pg.click('#brushChip'); pg.wait_for_timeout(100); check('brush chip opens atlas', W('#left')>250)
    pg.click('.side-toggle[data-side=right]'); pg.wait_for_timeout(100); check('toggle opens panel', W('#right')>250)
    pg.click('#mainMenu .drop-btn'); check('menu opens', pg.is_visible('#arrNew'))
    pg.click('#atlasMenu .drop-btn'); check('only one menu at a time', not pg.is_visible('#arrNew') and pg.is_visible('#ownShown'))
    pg.mouse.click(700,500); check('outside click closes', not pg.is_visible('#exportPng'))
    pg.click('#mainMenu .drop-btn'); pg.keyboard.press('Escape'); check('escape closes', not pg.is_visible('#exportPng'))
    with pg.expect_download() as d:
        pg.click('#mainMenu .drop-btn'); pg.click('#exportAll')
    check('export from menu', d.value.suggested_filename.endswith('.json'))
    # scrolled large grid: a click must hit the right cell
    ev("arr().w=64;arr().h=64;renderAll();zoom(40)"); ev("const s=document.getElementById('stage');s.scrollLeft=900;s.scrollTop=1100"); pg.wait_for_timeout(200)
    bx=pg.locator('#grid').bounding_box(); s=ev('ui.cell')
    pg.mouse.click(bx['x']+18+30*s+s/2, bx['y']+18+35*s+s/2); pg.wait_for_timeout(100)
    check('paint after scrolling', ev("arr().cells['30,35']===ui.brush"), ev("Object.keys(arr().cells)"))
    check('painted pixels on screen', ev("""(()=>{const x=18+30*ui.cell+ui.cell/2,y=18+35*ui.cell+ui.cell/2;
      for(const c of document.querySelectorAll('#grid .tile')){const l=parseFloat(c.style.left),t=parseFloat(c.style.top),w=parseFloat(c.style.width),h=parseFloat(c.style.height);
      if(x>=l&&x<l+w&&y>=t&&y<t+h){const k=c.width/w;const d=c.getContext('2d').getImageData((x-l)*k,(y-t)*k,1,1).data;return !(d[0]===24&&d[1]===27&&d[2]===31)}}return false})()"""))
    pg.screenshot(path='s_big.png')
    # resize the window across both layouts
    pg.set_viewport_size({'width':390,'height':760}); pg.wait_for_timeout(400)
    check('phone layout after resize', ev("document.getElementById('toolbar').parentElement.id")=='stageCol' and ev("document.getElementById('detailSection').parentElement.id")=='left')
    check('no overflow on phone', ev("document.documentElement.scrollWidth<=390"))
    pg.set_viewport_size({'width':1200,'height':800}); pg.wait_for_timeout(400)
    check('desktop layout again', ev("document.getElementById('toolbar').parentElement.id")=='float' and ev("document.getElementById('detailSection').parentElement.id")=='left')
    for w,h in [(761,600),(900,700),(1024,768),(1280,720)]:
        pg.set_viewport_size({'width':w,'height':h}); pg.wait_for_timeout(300)
        check(f'{w}x{h}: no page overflow, grid has room', ev(f"document.documentElement.scrollWidth<={w} && document.documentElement.scrollHeight<={h}") and W('#stage')>200 and ev("document.getElementById('stage').clientHeight")>300, (ev("document.documentElement.scrollWidth"),ev("document.documentElement.scrollHeight"),W('#stage')))
        pg.screenshot(path=f's_{w}.png')
    c=b.new_context(viewport={'width':1024,'height':768},has_touch=True,is_mobile=True); pg=c.new_page(); pg.on('pageerror',lambda e: errs.append(str(e))); pg.goto(u); pg.wait_for_timeout(300)
    check('tablet gets desktop frame', pg.evaluate("document.getElementById('toolbar').parentElement.id")=='float')
    print('errors', errs, 'fails', fails)
