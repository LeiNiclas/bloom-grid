"""Choosing a language: the browser decides at first, the menu after that."""
from config import APP
import helpers  # noqa: F401
from playwright.sync_api import sync_playwright

fails = []
def check(name, ok, info=''):
    if not ok:
        fails.append(name)
        print('FAIL', name, info)

with sync_playwright() as p:
    b = p.chromium.launch(); errors = []
    german = b.new_page(locale='de-DE', viewport={'width': 1400, 'height': 900})
    german.on('pageerror', lambda e: errors.append(str(e)))
    german.goto(APP)
    check('German for a German browser', german.inner_text('#clear') == 'Raster leeren' and german.evaluate("document.documentElement.lang") == 'de')
    check('German flower names', 'Weiße Lilie' in german.inner_text('#list'))
    german.fill('#search', 'white lily')
    check('search also takes English', german.locator('#list .flower').count() == 1)

    pg = b.new_page(viewport={'width': 1400, 'height': 900})
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(APP)
    pg.evaluate("pickFlower('white-lily'); edit(a => { a.cells['0,0'] = 'white-lily'; })")
    pg.click('#mainMenu .drop-btn')
    with pg.expect_navigation():
        pg.select_option('#langSelect', 'de')
    pg.wait_for_function("typeof arr === 'function'")
    check('switched to German', pg.inner_text('#clear') == 'Raster leeren' or pg.evaluate("document.getElementById('clear').textContent") == 'Raster leeren')
    check('the garden is still there', pg.evaluate("arr().cells['0,0']") == 'white-lily')
    pg.reload(); pg.wait_for_function("typeof arr === 'function'")
    check('the choice is kept', pg.evaluate("document.documentElement.lang") == 'de')
    check('no page errors', not errors, errors)
    b.close()
print('language fails:', fails)
