"""Path and water: placed like flowers, joined into areas, kept by copy, undo and old saves."""
from config import APP
import helpers  # noqa: F401
from playwright.sync_api import sync_playwright

errors, fails = [], []
def check(name, cond, info=''):
    print(('PASS ' if cond else 'FAIL ') + name + ('' if cond else f' {info}'))
    if not cond: fails.append(name)

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1440, 'height': 900})
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(APP); pg.wait_for_timeout(500)
    ev = pg.evaluate
    def pos(x, y):
        box = pg.locator('#grid').bounding_box(); s = ev('ui.cell')
        return box['x'] + 18 + x * s + s / 2, box['y'] + 18 + y * s + s / 2
    def click(x, y, **kw): pg.mouse.click(*pos(x, y), **kw)
    def drag(a, c, shift=False):
        pg.mouse.move(*pos(*a))
        if shift: pg.keyboard.down('Shift')
        pg.mouse.down(); pg.mouse.move(*pos(*c), steps=4); pg.mouse.up()
        if shift: pg.keyboard.up('Shift')
    n = lambda kind: ev(f'arr().{kind}.length')
    reset = lambda: ev("edit(a => { a.cells = {}; a.paths = []; a.water = []; a.planted = {}; })")
    # Is the pixel where four cells meet painted in the ground colour?
    def joined(kind, x, y):
        pg.mouse.move(2, 2); pg.wait_for_timeout(250)
        return ev(f"""(() => {{ const t = document.querySelector('#grid .tile'), r = window.devicePixelRatio, s = ui.cell;
          const [R, G, B] = t.getContext('2d').getImageData(Math.round(({x} * s + 2) * r), Math.round(({y} * s + 2) * r), 1, 1).data;
          return '#' + [R, G, B].map(v => v.toString(16).padStart(2, '0')).join('') === theme.{kind}; }})()""")

    pg.click('[data-tool=ground]')
    box = pg.locator('#groundOverwrite')
    check('overwrite flowers is off by default', ev('ui.overwrite') is False and box.is_visible() and not box.is_checked())
    click(2, 2); check('one cell of path', n('paths') == 1)
    reset(); pg.click('[data-size="2"]'); click(1, 1); check('2x2 path', n('paths') == 4, n('paths'))
    check('2x2 path has no hole', joined('path', 2, 2))
    pg.click('[data-ground=water]'); pg.click('[data-size="3"]'); click(6, 2); check('3x3 water', n('water') == 9, n('water'))
    check('water has no hole', joined('water', 6, 2) and joined('water', 7, 3))
    check('own brush size', ev('ui.size.paint') == 1)
    pg.click('[data-size="1"]'); drag((0, 6), (7, 6)); check('water by dragging', n('water') == 17, n('water'))
    click(0, 6); check('same ground again changes nothing', n('water') == 17)
    pg.click('#undo'); check('undo takes back the drag, not the repeat', n('water') == 9, n('water'))

    reset(); ev("edit(a => { a.cells['4,4'] = 'teal-lily'; a.paths = ['5,4']; })")
    drag((4, 4), (5, 4)); cells = ev('arr().cells')
    check('water keeps the flower and replaces the path', n('water') == 1 and n('paths') == 0 and cells == {'4,4': 'teal-lily'}, cells)
    pg.click('#undo'); pg.check('#groundOverwrite'); check('checkbox sets the state', ev('ui.overwrite') is True)
    drag((4, 4), (5, 4)); cells = ev('arr().cells')
    check('with overwrite water replaces flower and path', n('water') == 2 and n('paths') == 0 and not cells, cells)
    pg.click('#undo'); pg.uncheck('#groundOverwrite'); check('undo restores them', ev('arr().cells["4,4"]') == 'teal-lily' and n('paths') == 1)
    pg.click('[data-size="2"]'); click(4, 4, button='right'); check('right click erases', not ev('arr().cells["4,4"]'))
    pg.click('[data-size="1"]')

    reset(); drag((0, 0), (2, 2), shift=True); check('shift rectangle', n('water') == 9, n('water'))
    reset(); pg.click('[data-tool=shape]')
    check('chip shows water', pg.locator('#brushChip .label').inner_text() == 'Water')
    drag((2, 2), (8, 7)); check('shape places water', n('water') == 42 and not ev('arr().cells'), n('water'))
    reset(); pg.click('[data-tool=area]'); drag((0, 0), (3, 1)); pg.click('#areaFill')
    check('fill places water', n('water') == 8, n('water'))

    ev('copyArea(); stampBlock(ui.clip, {x: 6, y: 6}); endPaste()')
    check('copy and paste water', n('water') == 16, n('water'))
    ev("document.querySelector('[data-panel=gradient]').click()")
    check('no gradient on water', ev("gradientSteps(arr(), {x:0,y:0,w:4,h:2}, 'columns').length") == 0)

    pg.click('[data-tool=paint]')
    check('paint returns to the flower', ev('ui.material') == 'flower' and 'Water' not in pg.locator('#brushChip .label').inner_text())
    drag((10, 0), (11, 1), shift=True); check('flowers again', len(ev('arr().cells')) == 4)

    pg.click('[data-tool=plant]'); click(0, 0)
    check('water can be ticked off', ev("arr().planted['0,0']") == 'water')
    check('water is listed', 'Water' in pg.locator('#plantRows').inner_text(), pg.locator('#plantRows').inner_text())

    pg.click('[data-tool=ground]'); pg.click('#clearGround')
    check('remove all water keeps the rest', n('water') == 0 and len(ev('arr().cells')) == 4)

    # "Overwrite flowers": every way of laying path or water, off and on
    def flower_at(key):
        reset(); ev(f"edit(a => {{ a.cells['{key}'] = 'teal-lily'; }})")
    def over(how, kind, key, size, on):
        state = 'on' if on else 'off'
        cells, laid = ev('arr().cells'), n('paths' if kind == 'path' else 'water')
        covered = ev(f"arr().{'paths' if kind == 'path' else 'water'}.includes('{key}')")
        if on: check(f'overwrite {state}: {how} replaces the flower', not cells and covered and laid == size, (cells, laid))
        else: check(f'overwrite {state}: {how} leaves the flower', cells == {key: 'teal-lily'} and not covered and laid == size - 1, (cells, laid))
    for on in [False, True]:
        pg.click('[data-tool=ground]'); pg.set_checked('#groundOverwrite', on)
        for kind in ['path', 'water']:
            pg.click(f'[data-ground={kind}]'); pg.click('[data-size="2"]')
            flower_at('1,1'); click(1, 1); over(f'{kind} brush', kind, '1,1', 4, on)
        pg.click('[data-size="1"]')
        flower_at('1,1'); drag((0, 0), (2, 2), shift=True); over('shift rectangle', 'water', '1,1', 9, on)
        pg.click('[data-tool=shape]')
        flower_at('5,4'); drag((2, 2), (8, 7)); over('shape', 'water', '5,4', 42, on)
        pg.click('[data-tool=area]')
        flower_at('1,0'); drag((0, 0), (3, 1)); pg.click('#areaFill'); over('area fill', 'water', '1,0', 8, on)

    pg.click('[data-tool=ground]'); pg.uncheck('#groundOverwrite')
    reset(); click(3, 3); pg.click('[data-ground=path]'); click(3, 3)
    check('overwrite off: path still replaces water', n('paths') == 1 and n('water') == 0)
    pg.click('[data-ground=water]'); click(3, 3)
    check('overwrite off: water still replaces path', n('water') == 1 and n('paths') == 0)
    pg.click('[data-tool=paint]'); click(3, 3)
    check('overwrite off: flowers still paint over water', len(ev('arr().cells')) == 1 and n('water') == 0)
    reset(); ev("edit(a => { a.cells['6,6'] = 'teal-lily'; })")
    ev("stampBlock({w: 1, h: 1, cells: {}, paths: [], water: ['0,0']}, {x: 6, y: 6})")
    check('overwrite off: paste still replaces flowers', n('water') == 1 and not ev('arr().cells'))

    # Move takes path and water along
    ev("edit(a => { a.cells = {}; a.paths = ['1,1']; a.water = ['3,3'] })")
    pg.click('[data-tool=move]'); drag((1, 1), (5, 1)); drag((3, 3), (6, 3))
    check('move drags path and water', ev('arr().paths') == ['5,1'] and ev('arr().water') == ['6,3'], [ev('arr().paths'), ev('arr().water')])

    # the toolbar keeps its height whatever the chip shows
    height = lambda: ev("document.getElementById('toolbar').getBoundingClientRect().height")
    pg.click('[data-tool=ground]'); pg.click('[data-ground=path]'); on_path = height()
    pg.click('[data-ground=water]')
    check('toolbar height is the same for path and water', on_path == height(), [on_path, height()])

    # a save from before water existed
    pg.wait_for_timeout(500)
    ev("""localStorage.setItem('bloomGrid.v1', JSON.stringify({version:1, owned:[], colors:{}, current:'a1',
        arrangements:[{id:'a1', name:'Old', w:8, h:8, cells:{'1,1':'teal-lily'}, paths:['2,2']}]})); saveTimer = 0""")
    pg.reload(); pg.wait_for_timeout(400)
    check('old save loads', ev('arr().name') == 'Old' and n('paths') == 1 and n('water') == 0)

    pg.click('[data-tool=ground]'); pg.click('[data-ground=water]'); pg.click('[data-size="3"]'); click(5, 5)
    for theme in ['dark', 'light']:
        ev(f"setTheme('{theme}')"); pg.mouse.move(*pos(6, 1)); pg.wait_for_timeout(250)
        pg.screenshot(path=f'ground-{theme}.png')
    b.close()
print('errors:', errors); print('fails:', fails)
