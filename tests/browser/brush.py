"""A 2x2 brush is centred on the pointer: it reaches towards the half of the cell being pointed at."""
from config import APP
import helpers  # noqa: F401
from playwright.sync_api import sync_playwright

errors, fails = [], []
def check(name, cond, info=''):
    print(('PASS ' if cond else 'FAIL ') + name, '' if cond else info)
    if not cond: fails.append(name)

# Where in cell 5,5 to point, and the top left cell of the block that gives.
SPOTS = [((.25, .25), (4, 4)), ((.75, .25), (5, 4)), ((.25, .75), (4, 5)), ((.75, .75), (5, 5))]
block = lambda x, y: sorted(f'{x + i},{y + j}' for i in (0, 1) for j in (0, 1))

with sync_playwright() as p:
    b = p.chromium.launch()
    for name, device in [('mouse', dict(viewport={'width': 1440, 'height': 900})),
                         ('touch', dict(viewport={'width': 390, 'height': 760}, has_touch=True, is_mobile=True))]:
        pg = b.new_context(**device).new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(APP); pg.wait_for_timeout(500)
        if pg.locator('#tour[open]').count(): pg.keyboard.press('Escape')
        ev = pg.evaluate
        def at(fx, fy, x=5, y=5):
            box, s = pg.locator('#grid').bounding_box(), ev('ui.cell')
            return box['x'] + 18 + (x + fx) * s, box['y'] + 18 + (y + fy) * s
        press = lambda spot: pg.touchscreen.tap(*spot) if name == 'touch' else pg.mouse.click(*spot)
        ev("ui.tool = 'paint'; ui.size.paint = 2; ui.size.erase = 2; renderGrid()")
        for (fx, fy), corner in SPOTS:
            ev('arr().cells = {}; renderGrid()')
            press(at(fx, fy)); pg.wait_for_timeout(100)
            cells = sorted(ev('Object.keys(arr().cells)'))
            check(f'{name} paint at {fx},{fy}', cells == block(*corner), cells)
        ev("ui.tool = 'erase'; renderGrid()")
        press(at(.75, .75)); pg.wait_for_timeout(100)
        check(f'{name} erase', not ev('Object.keys(arr().cells).length'))
    b.close()
print('errors:', errors)
print('fails:', len(fails))
