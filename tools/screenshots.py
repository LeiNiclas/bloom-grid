"""Renders the pictures in docs/screenshots from the gardens in docs/readme-gardens.json.

Run with `npm run screenshots`; needs Playwright, as the browser tests do. To redo only some:
`python tools/screenshots.py planting themes` (after `npm run build:test`)."""
import base64
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / 'dist-test' / 'index.html').as_uri()
OUT = ROOT / 'docs' / 'screenshots'
GARDENS = json.loads((ROOT / 'docs' / 'readme-gardens.json').read_text(encoding='utf-8'))
DESKTOP = {'viewport': {'width': 1200, 'height': 800}, 'device_scale_factor': 2}
PHONE = {'viewport': {'width': 390, 'height': 760}, 'device_scale_factor': 3, 'has_touch': True, 'is_mobile': True}


def open_app(browser, garden=None, device=DESKTOP):
    """A fresh app holding the README gardens, with the named one on screen."""
    page = browser.new_context(locale='en-US', **device).new_page()
    page.on('pageerror', lambda e: sys.exit(f'page error: {e}'))
    data = dict(GARDENS)
    if garden:
        data['current'] = next(a['id'] for a in data['arrangements'] if a['name'] == garden)
    page.add_init_script(f'localStorage.setItem("bloomGrid.v1", {json.dumps(json.dumps(data))})')
    page.goto(URL)
    page.wait_for_timeout(500)
    page.evaluate("if ($('tour').open) $('tourSkip').click()")
    return page


def settle(page):
    """Fit the grid, drop hover and focus rings and wait for the drawing to finish."""
    page.evaluate("document.activeElement.blur(); renderAll(); zoomToFit(true)")
    page.wait_for_timeout(900)


def point(page, x, y):
    """Screen position of the middle of a grid cell, counted from 0."""
    box = page.locator('#grid').bounding_box()
    cell = page.evaluate('ui.cell')
    return box['x'] + 18 + cell * (x + .5), box['y'] + 18 + cell * (y + .5)


def only_species(page, *names):
    page.evaluate("names => { prefs.collapsed.species = SPECIES.filter(s => !names.includes(s)); renderList(); }", list(names))


def show_recipe(page, flower):
    page.evaluate("id => pickFlower(id)", flower)
    page.get_by_text('How to breed it').click()


def save(page, name):
    page.screenshot(path=str(OUT / f'{name}.png'))
    print('wrote', name)


def overview(browser):
    page = open_app(browser, 'My garden')
    page.click('[data-panel=info]')
    show_recipe(page, 'sunset-king-protea')
    page.get_by_text('Flower colours').click()
    page.evaluate("setTool('inspect')")
    settle(page)
    save(page, 'overview')


def gradient(browser):
    page = open_app(browser, 'Gradient along the river')
    only_species(page, 'Amaryllis', 'Sunflower')
    show_recipe(page, 'lime-amaryllis')
    page.click('[data-panel=gradient]')
    page.evaluate("setTool('area')")
    settle(page)
    page.mouse.move(*point(page, 0, 4))
    page.mouse.down()
    page.mouse.move(*point(page, 15, 5), steps=8)
    page.mouse.up()
    page.select_option('#orgMode', 'blend')
    page.select_option('#blendStart', 'lime-amaryllis')
    page.select_option('#blendEnd', 'violet-daisy')
    page.click('#blendAddStop')
    page.select_option('#blendOptions select.via', 'teal-lily')
    page.evaluate("const v = $('blendVariety'); v.value = 100; v.dispatchEvent(new Event('input'))")
    page.select_option('#orgPattern', 'columns')
    page.get_by_text('More options').click()
    page.check('#orgOwned')
    page.evaluate("document.activeElement.blur()")
    page.wait_for_timeout(900)
    save(page, 'gradient')


def breeding(browser):
    page = open_app(browser, 'Breeding made easy')
    only_species(page, 'Stock')
    show_recipe(page, 'nightstar-stock')
    page.click('[data-panel=breeding]')
    page.select_option('#breedSpecies', 'Stock')
    settle(page)
    page.locator('.cross[data-child=nightstar-stock]').get_by_text('Place pair').click()
    page.get_by_role('button', name='Rotate').click()
    page.evaluate("document.querySelector('#list .fold[data-group=Stock]').scrollIntoView()")
    page.mouse.move(*point(page, 7, 4))
    page.wait_for_timeout(900)
    save(page, 'breeding')


def planting(browser):
    page = open_app(browser, 'Yellow flower field')
    # The top half and a bit of the next row are in the ground already.
    page.evaluate("""edit(a => { for (const [key, id] of Object.entries(a.cells)) {
      const [x, y] = key.split(',').map(Number);
      if (y < 4 || (y === 4 && x < 3)) a.planted[key] = id;
    } })""")
    page.evaluate("setTool('plant')")
    settle(page)
    save(page, 'planting')


def phone(browser):
    page = open_app(browser, device=PHONE)
    page.evaluate("""(() => {
      const ids = blendIds('yellow-daisy', 'blue-agapanthus', 11, FLOWERS.map(f => f.id), .6);
      setOwned(FLOWERS.map(f => f.id), true);
      edit(a => { a.name = 'Sunset bed'; a.w = 4; a.h = 8; a.cells = {}; a.paths = []; a.water = []; a.planted = {};
        for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) a.cells[x + ',' + y] = ids[Math.min(ids.length - 1, x + y)]; });
      pickFlower(ids[0]);
    })()""")
    settle(page)
    save(page, 'phone')


def themes(browser):
    """All preset themes side by side in slanted strips, light ones first."""
    presets = [('light', 'Light'), ('petals', 'Pastel petals'), ('ice', 'Ice crystal'),
               ('dark', 'Dark'), ('garden', 'Night garden'), ('twilight', 'Twilight')]
    width, height, bar, slant = 1200, 800, 52, 131
    page = open_app(browser, 'Rainbow!')
    page.evaluate("setOwned(FLOWERS.map(f => f.id), true); pickFlower('blue-agapanthus'); setTool('inspect')")
    page.click('#filterToggle')
    page.select_option('#atlasSort', 'name')
    page.click('[data-panel=info]')
    shots = []
    for theme, _ in presets:
        page.click('#mainMenu .drop-btn')
        page.click('#lookBtn')
        page.click(f'#presets [data-theme={theme}]')
        page.click('#look button[class=on]')
        page.mouse.move(width / 2, height - 5)
        settle(page)
        shots.append('data:image/png;base64,' + base64.b64encode(page.screenshot()).decode())

    step = width / len(presets)

    def edge(k, y):
        """Where the border before strip k crosses height y."""
        return 0 if k == 0 else width if k == len(presets) else k * step + slant * (1 - 2 * y / height)

    svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height + bar}" style="display:block">',
           f'<rect y="{height}" width="{width}" height="{bar}" fill="#25282d"/>']
    for k, ((_, label), shot) in enumerate(zip(presets, shots)):
        corners = f'{edge(k, 0)},0 {edge(k + 1, 0)},0 {edge(k + 1, height)},{height} {edge(k, height)},{height}'
        svg.append(f'<clipPath id="c{k}"><polygon points="{corners}"/></clipPath>'
                   f'<image href="{shot}" width="{width}" height="{height}" clip-path="url(#c{k})"/>')
        svg.append(f'<text x="{(edge(k, height) + edge(k + 1, height)) / 2}" y="{height + 34}" text-anchor="middle" '
                   f'fill="#f2f3f4" style="font:600 22px system-ui">{label}</text>')
    svg += [f'<line x1="{edge(k, 0)}" y1="0" x2="{edge(k, height)}" y2="{height}" stroke="#fff" stroke-width="1.25"/>'
            for k in range(1, len(presets))]
    sheet = browser.new_context(viewport={'width': width, 'height': height + bar}, device_scale_factor=2).new_page()
    sheet.set_content('<body style="margin:0">' + ''.join(svg) + '</svg>')
    sheet.wait_for_timeout(800)
    save(sheet, 'themes')


SHOTS = {f.__name__: f for f in (overview, gradient, breeding, planting, phone, themes)}

if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for name in sys.argv[1:] or SHOTS:
            SHOTS[name](browser)
        browser.close()
