"""Choosing a theme, the folded atlas filters and the bloom after planting."""
from config import APP
import helpers  # noqa: F401
from playwright.sync_api import sync_playwright

fails = []
def check(name, ok, info=''):
    if not ok:
        fails.append(name)
        print('FAIL', name, info)

BG = "getComputedStyle(document.body).backgroundColor"

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1400, 'height': 900}); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(APP)
    ev = pg.evaluate
    ev("flushSave()")
    before = ev("JSON.stringify(state)")

    check('dark by default', ev(BG) == 'rgb(16, 18, 20)', ev(BG))
    pg.click('#mainMenu .drop-btn'); pg.click('#lookBtn')
    pg.click('#presets [data-theme=light]')
    check('light preset', ev(BG) == 'rgb(238, 241, 238)' and ev("document.documentElement.dataset.scheme") == 'light', ev(BG))
    ev("$('themeBg').value = '#402030'; $('themeBg').dispatchEvent(new Event('input'))")
    check('a colour still being picked waits', ev("prefs.theme") == 'light', ev("prefs.theme"))
    pg.wait_for_timeout(300)
    check('own background', ev("prefs.theme") == 'custom' and ev(BG) == 'rgb(64, 32, 48)', ev(BG))
    pg.keyboard.press('e')
    check('shortcuts are off in the dialog', ev("ui.tool") == 'paint')
    ev("$('themeBg').value = '#203040'; $('themeBg').dispatchEvent(new Event('input')); $('look').close()")
    pg.wait_for_timeout(50)
    check('closing applies a waiting colour', ev(BG) == 'rgb(32, 48, 64)', ev(BG))
    pg.click('#mainMenu .drop-btn'); pg.click('#lookBtn')
    ev("$('themeBg').value = '#402030'; $('themeBg').dispatchEvent(new Event('input'))")
    pg.wait_for_timeout(300)
    pg.click('#look button[class=on]')
    pg.wait_for_timeout(100); pg.reload()
    check('choice survives a reload', ev(BG) == 'rgb(64, 32, 48)', ev(BG))
    check('the garden data is untouched', ev("JSON.stringify(state)") == before)

    check('filters start folded', not pg.locator('#filterSpecies').is_visible())
    pg.click('#filterToggle'); pg.select_option('#filterSpecies', 'Daisy'); pg.click('#filterToggle')
    check('a hidden filter is marked', ev("$('filterToggle').classList.contains('active')") and pg.locator('#list .flower').count() == 6)

    box = pg.locator('#grid').bounding_box()
    pg.mouse.click(box['x'] + 18 + ev("ui.cell") * 1.5, box['y'] + 18 + ev("ui.cell") * 1.5)
    pg.wait_for_timeout(500)
    check('planting works with the bloom', ev("Object.keys(arr().cells)") == ['1,1'], ev("Object.keys(arr().cells)"))
    check('no page errors', not errors, errors)
    b.close()
print('themes fails:', fails)
