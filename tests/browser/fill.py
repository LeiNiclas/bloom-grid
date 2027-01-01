"""Fill tool: connected areas, erasing, and a gradient laid into an area of any shape."""
from config import APP
import helpers  # noqa: F401
from playwright.sync_api import sync_playwright

errors, fails = [], []
def check(name, cond, info=''):
    print(('PASS ' if cond else 'FAIL ') + name + ('' if cond else f' {info}'))
    if not cond: fails.append(name)

with sync_playwright() as p:
    b = p.chromium.launch()
    for tag, opts in [('desktop', dict(viewport={'width': 1440, 'height': 900})),
                      ('phone', dict(viewport={'width': 360, 'height': 700}, has_touch=True, is_mobile=True))]:
        pg = b.new_context(**opts).new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(APP); pg.wait_for_timeout(500)
        ev = pg.evaluate
        ev("if (document.getElementById('tour').open) document.getElementById('tourSkip').click()")
        def pos(x, y):
            box = pg.locator('#grid').bounding_box(); s = ev('ui.cell')
            return box['x'] + 18 + x * s + s / 2, box['y'] + 18 + y * s + s / 2
        def tap(x, y, **kw):
            if tag == 'phone': pg.touchscreen.tap(*pos(x, y))
            else: pg.mouse.click(*pos(x, y), **kw)
            pg.wait_for_timeout(120)
        # 6x5 bed with a wall of path in column 2
        setup = lambda: ev("edit(a => { a.w = 6; a.h = 5; a.cells = {}; a.water = []; a.planted = {}; a.paths = ['2,0','2,1','2,2','2,3','2,4'] }); renderAll(); zoomToFit(true)")
        count = lambda: ev('Object.keys(arr().cells).length')

        setup(); ev("setTool('fill')")
        tap(0, 0); check(tag + ' fill stops at the path', count() == 10, count())
        tap(2, 0); check(tag + ' a path area is filled with the flower', count() == 15 and ev('arr().paths.length') == 0, count())
        pg.click('[data-with=water]'); tap(0, 0); check(tag + ' the same flower area becomes water', ev('arr().water.length') == 15 and count() == 0, ev('arr().water.length'))
        pg.click('[data-with=erase]'); tap(1, 1); check(tag + ' erase empties the area', ev('arr().water.length') == 0)
        ev("document.getElementById('undo').click()"); check(tag + ' one undo restores it', ev('arr().water.length') == 15)

        setup(); pg.click('[data-with=flower]'); ev("ui.fillWith = 'flower'")
        ev("setOwned(FLOWERS.map(f => f.id), true)"); pg.check('#fillGradient')
        tap(4, 2); pg.wait_for_timeout(300)
        check(tag + ' gradient mode marks the area without filling it', count() == 0 and ev('ui.region.size') == 15, count())
        check(tag + ' the gradient panel shows it', 'Filled area, 15 cells' in pg.inner_text('#orgTarget'), pg.inner_text('#orgTarget'))
        pg.click('#orgApply'); pg.wait_for_timeout(200)
        keys = ev('Object.keys(arr().cells)')
        check(tag + ' the gradient stays inside the area', len(keys) == 15 and all(int(k.split(',')[0]) > 2 for k in keys) and ev('arr().paths.length') == 5, keys)
    b.close()
print('errors:', errors)
print('fails:', fails)
