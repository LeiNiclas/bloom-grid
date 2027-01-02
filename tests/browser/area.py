"""Area selection, copy and paste, planting mode, blending."""
from config import APP
import helpers  # noqa: F401
from playwright.sync_api import sync_playwright
import pathlib, json
u = APP
fails = []
def check(name, ok, info=''):
    if not ok: fails.append((name, info))
with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------------- desktop
    c = b.new_context(viewport={'width': 1400, 'height': 950}, accept_downloads=True); pg = c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(u)
    ev = pg.evaluate
    def at(x, y):
        bx = pg.locator('#grid').bounding_box(); s = ev('ui.cell')
        return bx['x'] + 18 + x * s + s / 2, bx['y'] + 18 + y * s + s / 2
    def click(x, y, **kw): pg.mouse.click(*at(x, y), **kw); pg.wait_for_timeout(30)
    def drag(a, z, button='left'):
        pg.mouse.move(*at(*a)); pg.mouse.down(button=button); pg.mouse.move(*at(*z), steps=8); pg.mouse.up(button=button); pg.wait_for_timeout(50)

    # blend: stops and leaving out
    ev("arr().w=24; arr().h=6; renderAll()")
    pg.select_option('#orgMode', 'blend')
    pg.click('#blendAddStop'); check('stop added', ev('viaSelects().length') == 1)
    pg.select_option('#blendOptions select.via', 'yellow-daisy')
    ids = ev('gradientPlan().ids')
    check('stop in blend, in order', ids[0] == 'red-amaryllis' and ids[-1] == 'blue-agapanthus' and 'yellow-daisy' in ids[1:-1], ids)
    for v in (0, 50, 100):
        ids = ev(f"($('blendVariety').value={v}, gradientPlan().ids)")
        check(f'variety {v}: unique, keeps stop', len(set(ids)) == len(ids) and 'yellow-daisy' in ids, ids)
    pg.click('#blendAddStop'); pg.click('#blendAddStop')
    check('three stops max', ev('viaSelects().length') == 3 and pg.locator('#blendAddStop').is_disabled())
    pg.locator('.via-row button').nth(2).click(); pg.locator('.via-row button').nth(1).click()
    check('stop removed', ev('viaSelects().length') == 1)
    ev("$('blendVariety').value=0; renderOrganiser()")
    for w in (1, 2, 3, 4, 7):
        r = ev(f"(arr().w={w}, arr().h=1, gradientPlan())")
        need = ['red-amaryllis', 'blue-agapanthus'][:min(w, 2)]
        check(f'small area {w}', len(r['cells']) == w and all(n in r['cells'].values() for n in need) and (w < 3 or 'yellow-daisy' in r['cells'].values()), r['ids'])
    ev("arr().w=24; arr().h=6; renderAll()")
    pg.click('#blendSwap')
    check('swap', ev("[$('blendStart').value, $('blendEnd').value]") == ['blue-agapanthus', 'red-amaryllis'])
    pg.click('#blendSwap')
    before = ev('gradientPlan().ids'); victim = before[1] if before[1] != 'yellow-daisy' else before[2]
    idx = before.index(victim); pg.locator('#preview .chip').nth(idx).click()
    after = ev('gradientPlan().ids')
    check('chip tap leaves flower out', victim not in after and after[0] == before[0] and after[-1] == before[-1], [victim, after])
    check('left-out list shown', pg.locator('#leftOut').is_visible() and pg.locator('#leftOut .chip').count() == 1)
    pg.locator('#preview .chip').first.click()
    check('start cannot be left out', ev('ui.excluded.size') == 1)
    pg.locator('#leftOut .chip').click(); check('brought back', ev('gradientPlan().ids') == before)
    pg.locator('#preview .chip').nth(idx).click(); pg.click('#restoreAll'); check('restore all', ev('ui.excluded.size') == 0 and not pg.locator('#leftOut').is_visible())
    pg.select_option('#orgMode', 'sort'); ev("$('orgSource').value='all'; $('orgOwnedAll').checked=false; renderOrganiser()")
    v = ev('gradientPlan().ids')[1]; pg.locator('#preview .chip').nth(1).click()
    check('leave out in sort mode', v not in ev('gradientPlan().ids')); pg.click('#restoreAll')

    # copy, paste, mirror
    ev("arr().w=12; arr().h=8; arr().cells={'0,0':'red-amaryllis','1,0':'yellow-daisy','0,1':'blue-agapanthus'}; arr().paths=['1,1']; renderAll(); zoomToFit(true)")
    pg.click('button[data-tool=area]'); drag((0, 0), (1, 1))
    check('area bar buttons', pg.locator('#areaMirrorRight').is_visible())
    pg.click('#areaMirrorRight')
    cells = ev('arr().cells')
    check('mirror right', cells.get('3,0') == 'red-amaryllis' and cells.get('2,0') == 'yellow-daisy' and cells.get('3,1') == 'blue-agapanthus' and '2,1' in ev('arr().paths'), cells)
    pg.click('#areaMirrorDown')
    cells = ev('arr().cells')
    check('mirror down of both halves', cells.get('0,3') == 'red-amaryllis' and cells.get('3,3') == 'red-amaryllis' and cells.get('1,2') is None and '1,2' in ev('arr().paths'), [cells, ev('arr().paths')])
    pg.click('#undo'); check('mirror undo', ev("arr().cells['0,3']") is None)
    ev("ui.area={x:0,y:0,w:2,h:2}; renderGrid()"); pg.keyboard.press('Control+c')
    check('paste mode', ev('ui.pasting') and pg.locator('#pasteBar').is_visible() and not pg.locator('#areaBar').is_visible())
    click(6, 4); c1 = ev('arr().cells')
    check('pasted', c1.get('6,4') == 'red-amaryllis' and c1.get('7,4') == 'yellow-daisy' and c1.get('6,5') == 'blue-agapanthus' and '7,5' in ev('arr().paths'), c1)
    pg.click('#turnR'); click(9, 4); c1 = ev('arr().cells')
    check('rotated clockwise', c1.get('10,4') == 'red-amaryllis' and c1.get('10,5') == 'yellow-daisy' and c1.get('9,4') == 'blue-agapanthus', c1)
    pg.click('#turnR'); pg.click('#turnR'); pg.click('#turnR'); pg.click('#turnH')
    click(11, 7); c1 = ev('arr().cells'); check('clipped at the edge', c1.get('11,7') == 'yellow-daisy', c1)
    pg.click('#pasteDone'); check('paste ends', not ev('ui.pasting') and not pg.locator('#pasteBar').is_visible())
    check('paste button stays', pg.evaluate("!document.getElementById('pasteBtn').hidden"))
    pg.keyboard.press('Control+v'); pg.keyboard.press('Escape'); check('esc ends paste', not ev('ui.pasting'))
    pg.click('#arrNew'); pg.wait_for_timeout(100); pg.fill('#askInput', 'Second'); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    pg.click('#pasteBtn'); click(0, 0); check('paste into another arrangement', ev("arr().name") == 'Second' and ev("arr().cells['0,0']") is not None)
    pg.keyboard.press('Escape')

    # planting
    ev("switchTo(state.arrangements[0].id); arr().cells={'0,0':'red-amaryllis','1,0':'yellow-daisy','2,0':'yellow-daisy'}; arr().paths=['3,0']; arr().planted={}; renderAll()")
    pg.wait_for_timeout(100)
    pg.keyboard.press('g'); check('plant tool', ev('ui.tool') == 'plant' and pg.locator('#plantBar').is_visible())
    check('start count', '0 of 4' in pg.locator('#plantBar span').inner_text())
    click(0, 0); check('mark one', '1 of 4' in pg.locator('#plantBar span').inner_text())
    click(0, 0); check('unmark', '0 of 4' in pg.locator('#plantBar span').inner_text())
    drag((0, 0), (5, 0)); check('drag marks all incl. path', 'All 4' in pg.locator('#plantBar span').inner_text(), pg.locator('#plantBar span').inner_text())
    click(1, 0, button='right'); check('right click unmarks, keeps flower', ev("arr().cells['1,0']") == 'yellow-daisy' and '3 of 4' in pg.locator('#plantBar span').inner_text())
    check('tally progress', '1/2 planted' in pg.locator('#tally').inner_text(), pg.locator('#tally').inner_text())
    pg.keyboard.press('Delete'); check('delete key harmless while planting', ev('Object.keys(arr().cells).length') == 3)
    ev("edit(a=>setContent(a,{x:0,y:0},'blue-agapanthus'))"); check('changed cell is not planted', ev('progress().done') == 2)
    pg.click('#undo'); check('undo restores mark', ev('progress().done') == 3)
    pg.wait_for_timeout(400); pg.reload(); check('marks persist', ev('progress().done') == 3)
    with pg.expect_download() as d: ev("$('exportOne').click()")
    data = json.loads(pathlib.Path(d.value.path()).read_text())
    check('marks exported', len(data['arrangements'][0]['planted']) == 3)
    ev("arr().planted={}; save()")
    n = ev('state.arrangements.length'); ev(f"importData({json.dumps(data)})")
    check('import merges marks into identical design', ev('state.arrangements.length') == n and ev('progress().done') == 3)
    data['arrangements'][0]['planted'] = {'0,0': '<img>', '99,99': 'path', 'x': 'path'}; data['arrangements'][0]['name'] = 'Hostile'
    ev(f"importData({json.dumps(data)})"); check('bad marks dropped', ev('Object.keys(arr().planted).length') == 0)
    ev("switchTo(state.arrangements[0].id)"); pg.keyboard.press('g'); pg.click('#plantReset'); check('reset', ev('progress().done') == 0)
    pg.click('#toast button'); check('reset undo', ev('progress().done') == 3)
    # elliptical and triangular selections only touch the cells inside the shape
    ev("edit(a=>{a.w=16;a.h=12;a.cells={};a.paths=[];a.water=[]}); ui.area=ui.region=null; endPaste(); renderAll()")
    pg.click('[data-tool=area]'); pg.click('[data-select=ellipse]'); pg.check('#selectSquare'); drag((0,0),(8,4))
    n = lambda: ev('Object.keys(arr().cells).length')
    check('round selection is 9 x 9', ev('[ui.area.w, ui.area.h, ui.area.mask.size]') == [9, 9, 69], ev('[ui.area.w, ui.area.h, ui.area.mask?.size]'))
    pg.click('#areaFill'); check('fill stays inside the ellipse', n() == 69 and not ev("arr().cells['0,0']"), n())
    ev("edit(a=>{a.cells['0,0']='teal-lily'})"); pg.click('#areaErase'); check('erase stays inside the ellipse', n() == 1, n())
    ev("edit(a=>{a.cells={}})"); pg.uncheck('#selectSquare'); pg.click('[data-select=triangle]'); drag((0,0),(4,2))
    pg.click('#areaFill'); filled = n(); pg.click('#areaMirrorRight')
    check('mirrored triangle stays a triangle', ev('ui.area.w') == 10 and ev('ui.area.mask.size') == 2 * filled and n() == 2 * filled, n())
    pg.click('[data-select=rect]'); drag((0,0),(3,3)); check('rectangle has no mask', ev('!ui.area.mask'))
    pg.screenshot(path='n_desk.png')
    check('no errors desktop', not errs, errs)

    # ---------------- phone
    for vw, vh in ((390, 760), (320, 568), (844, 390)):
        c = b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=2, has_touch=True, is_mobile=True); m = c.new_page(); errs = []
        m.on('pageerror', lambda e: errs.append(str(e))); m.goto(u); ev = m.evaluate; cdp = c.new_cdp_session(m)
        ev("arr().cells={'0,0':'red-amaryllis','1,0':'yellow-daisy','0,1':'blue-agapanthus'}; renderAll()"); m.wait_for_timeout(200)
        def pos(x, y):
            bx = m.locator('#grid').bounding_box(); s = ev('ui.cell'); return bx['x'] + 18 + x * s + s / 2, bx['y'] + 18 + y * s + s / 2
        def tap(x, y): m.touchscreen.tap(*pos(x, y)); m.wait_for_timeout(80)
        def swipe(a, z):
            (x0, y0), (x1, y1) = pos(*a), pos(*z)
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0}]})
            for i in range(1, 9):
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 + (x1 - x0) * i / 8, 'y': y0 + (y1 - y0) * i / 8}]})
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); m.wait_for_timeout(450)
        tag = f'{vw}x{vh}'
        m.tap('#toolBtn'); m.wait_for_timeout(100)
        sizes = ev("[...$('tools').children].map(b=>{const r=b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), b.scrollWidth<=b.clientWidth, r.right<=innerWidth]})")
        check(tag + ' tools fit', all(s[0] >= 36 and s[1] >= 36 and s[2] and s[3] for s in sizes), sizes)
        m.tap('#toolBtn')
        def bar(id):
            r = ev(f"(()=>{{const e=$('{id}'), r=e.getBoundingClientRect(), s=$('stageBox').getBoundingClientRect(); return [r.left>=s.left, r.right<=s.right+.5, r.top>=s.top, Math.round(r.height), Math.round(s.height), Math.min(...[...e.querySelectorAll('button')].map(b=>b.getBoundingClientRect().height))]}})()")
            check(f'{tag} {id} inside the stage', r[0] and r[1] and r[2] and r[3] < r[4] * .6 and r[5] >= 36, r)
        m.tap('button[data-tool=area]'); swipe((0, 0), (1, 1)); bar('areaBar'); m.screenshot(path=f'n_area_{vw}.png')
        m.tap('#areaCopy'); check(tag + ' paste mode', ev('ui.pasting')); bar('pasteBar')
        tap(2, 2); check(tag + ' tap pastes', ev("arr().cells['2,2']") == 'red-amaryllis', ev('arr().cells'))
        swipe((2, 4), (3, 5)); check(tag + ' drag then release pastes once', ev("arr().cells['3,5']") == 'red-amaryllis' and ev("arr().cells['2,4']") is None, ev('arr().cells'))
        m.screenshot(path=f'n_paste_{vw}.png'); m.tap('#pasteDone'); check(tag + ' done', not ev('ui.pasting'))
        m.tap('button[data-tool=plant]'); bar('plantBar')
        tap(0, 0); check(tag + ' tap plants', ev('progress().done') == 1)
        swipe((0, 0), (1, 0)); check(tag + ' swipe from a planted cell unmarks', ev('progress().done') == 0, ev('arr().planted'))
        swipe((0, 0), (1, 0)); check(tag + ' swipe marks', ev('progress().done') == 2, ev('arr().planted'))
        check(tag + ' flowers untouched', ev("arr().cells['0,0']") == 'red-amaryllis')
        m.screenshot(path=f'n_plant_{vw}.png')
        m.tap('#plantToggle'); check(tag + ' list opens', m.locator('#plantRows').is_visible()); m.tap('#plantToggle')
        if vw == 390:
            m.tap('#panelBtn'); m.tap('[data-panel=gradient]'); m.select_option('#orgMode', 'blend'); m.locator('#blendAddStop').tap()
            m.wait_for_function("document.getAnimations().every(a => a.playState !== 'running')")
            h = [m.locator(s).first.bounding_box()['height'] for s in ('#blendAddStop', '.via-row button', '.via-row select', '#preview .chip')]
            check('touch sizes in blend', h[0] >= 40 and h[1] >= 40 and h[2] >= 40 and h[3] >= 28, h)
            m.screenshot(path='n_blend1.png')
            m.locator('#preview .chip').nth(1).tap(); m.locator('#leftOut').scroll_into_view_if_needed(); m.wait_for_timeout(200)
            check('leave out by touch', ev('ui.excluded.size') == 1); m.screenshot(path='n_blend2.png')
        check(tag + ' no errors', not errs, errs)
print('fails:', len(fails))
for f in fails: print(f)
