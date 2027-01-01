"""The guided tour: every step on desktop and phone, leaving it, and when it starts by itself."""
from config import APP, BUILD
import helpers  # noqa: F401
from playwright.sync_api import sync_playwright

fails = []
def check(name, ok, info=''):
    if not ok:
        fails.append(name)
        print('FAIL', name, info)

BOXES = """(() => { const r = id => { const b = document.getElementById(id).getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
  return {card: r('tourCard'), spot: document.getElementById('tourSpot').classList.contains('none') ? null : r('tourSpot'), w: innerWidth, h: innerHeight}; })()"""

SIZES = {
    'desktop': {'viewport': {'width': 1400, 'height': 900}},
    'narrow': {'viewport': {'width': 900, 'height': 700}},
    'phone': {'viewport': {'width': 390, 'height': 780}, 'has_touch': True, 'is_mobile': True},
    'small': {'viewport': {'width': 320, 'height': 568}, 'has_touch': True, 'is_mobile': True},
    'landscape': {'viewport': {'width': 780, 'height': 360}, 'has_touch': True, 'is_mobile': True},
}

with sync_playwright() as p:
    b = p.chromium.launch()
    for tag, options in SIZES.items():
        pg = b.new_page(**options); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(APP); pg.wait_for_timeout(200)
        ev = pg.evaluate
        check(tag + ' no autostart in the test build', not ev("$('tour').open"))
        before = ev("JSON.stringify(state)")
        ev("startTour()")
        total = ev("TOUR_STEPS.length")
        for i in range(total):
            box = ev(BOXES)
            left, top, right, bottom = box['card']
            check(f'{tag} step {i + 1} card on screen', left >= 0 and top >= 0 and right <= box['w'] and bottom <= box['h'], box)
            check(f'{tag} step {i + 1} points at something', (box['spot'] is None) == (i == 0))  # only the welcome has no target
            pg.screenshot(path=f'tour-{tag}-{i + 1}.png')
            if i == 2:
                pg.keyboard.press('e')
                check(tag + ' shortcuts are off during the tour', ev("ui.tool") == 'paint')
                pg.mouse.click(box['w'] / 2, box['h'] / 2)
            pg.click('#tourNext')
        check(tag + ' Done closes it', not ev("$('tour').open"))
        check(tag + ' data unchanged', ev("JSON.stringify(state)") == before)
        ev("startTour()"); pg.click('#tourNext'); pg.click('#tourBack')
        check(tag + ' Back', ev("$('tourCount').textContent").startswith('1 of'))
        pg.click('#tourSkip')
        check(tag + ' Skip closes it', not ev("$('tour').open"))
        ev("startTour()"); pg.keyboard.press('Escape'); pg.wait_for_timeout(50)
        check(tag + ' Escape closes it', not ev("$('tour').open"))
        menu = '#menuBtn' if ev("phone.matches") else '#mainMenu .drop-btn'
        pg.click(menu); pg.click('#tourBtn')
        check(tag + ' starts from the menu', ev("$('tour').open"))
        check(tag + ' no page errors', not errors, errors)
        pg.close()

    # Autostart exists only in the normal build, so it is checked there.
    single = BUILD.parents[1] / 'dist-single' / 'index.html'
    if single.exists():
        ctx = b.new_context(); pg = ctx.new_page(); pg.goto(single.as_uri()); pg.wait_for_timeout(300)
        shown = "document.getElementById('tour').open"
        check('first visit starts the tour', pg.evaluate(shown))
        pg.click('#tourSkip'); pg.reload(); pg.wait_for_timeout(300)
        check('not again after Skip', not pg.evaluate(shown))
        pg.evaluate("localStorage.clear(); localStorage.setItem('bloomGrid.v1', JSON.stringify({arrangements: [{name: 'Old'}]}))")
        pg.reload(); pg.wait_for_timeout(300)
        check('not for someone with a saved garden', not pg.evaluate(shown))
        ctx.close()
    else:
        print('note: dist-single is missing, autostart not checked')
    b.close()
print('tour fails:', fails)
