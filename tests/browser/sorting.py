"""Sorting of the atlas and of the "This grid" list, and that the choice survives a reload."""
from config import APP
import helpers  # noqa: F401
from playwright.sync_api import sync_playwright

fails = []
def check(name, ok, info=''):
    if not ok:
        fails.append(name)
        print('FAIL', name, info)

NAMES = "[...document.querySelectorAll('#list .flower')].map(r => BY_ID.get(r.dataset.id).name)"
TIERS = "[...document.querySelectorAll('#list .flower')].map(r => BY_ID.get(r.dataset.id).rarity)"
HEADS = "[...document.querySelectorAll('#list .species b')].map(b => b.textContent)"
TALLY = "[...document.querySelectorAll('#tally tr td:nth-child(2)')].map(td => td.firstChild.textContent.replace(' (unowned)', ''))"

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1400, 'height': 900}); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(APP)
    ev = pg.evaluate
    ev("edit(a => ['yellow-daisy','starlace-bellflower','white-lily','red-amaryllis'].forEach((id, x) => a.cells[x + ',0'] = id))")

    check('atlas starts by species', ev(HEADS)[0] == 'Lily' and len(ev(NAMES)) == 93)
    pg.select_option('#atlasSort', 'name')
    names = ev(NAMES)
    check('atlas by name', names == sorted(names) and len(names) == 93 and ev(HEADS) == [], names[:5])
    check('rows show the full name', pg.locator('#list .flower .name').first.inner_text().startswith(names[0]))
    pg.select_option('#atlasSort', 'rarity')
    tiers = ev(TIERS)
    check('atlas by rarity', tiers == sorted(tiers) and ev(HEADS) == ['Common', 'Uncommon', 'Rare', 'Stellar'], ev(HEADS))

    pg.click('[data-panel=info]')
    check('tally starts by species', ev(TALLY) == ['White Lily', 'Starlace Bellflower', 'Red Amaryllis', 'Yellow Daisy'], ev(TALLY))
    pg.select_option('#tallySort', 'name')
    check('tally by name', ev(TALLY) == ['Red Amaryllis', 'Starlace Bellflower', 'White Lily', 'Yellow Daisy'], ev(TALLY))
    pg.select_option('#tallySort', 'rarity')
    check('tally by rarity', ev(TALLY) == ['White Lily', 'Red Amaryllis', 'Yellow Daisy', 'Starlace Bellflower'], ev(TALLY))

    pg.wait_for_timeout(400); pg.reload()
    check('choice survives a reload', ev("[$('atlasSort').value, $('tallySort').value]") == ['rarity', 'rarity'] and ev(HEADS)[0] == 'Common')
    pg.screenshot(path='sort-desktop.png')

    off = ev("""(() => { const own = document.querySelector('#list .own'); own.click();
      const b = document.querySelector('#list .own.yes'), box = b.getBoundingClientRect();
      const range = getComputedStyle(b, '::before');
      return [getComputedStyle(b).columnGap, box.width]; })()""")
    check('no gap shifts the tick', off[0] in ('0px', 'normal'), off)
    pg.locator('#list .own.yes').first.screenshot(path='tick.png')
    check('no page errors', not errors, errors)
    b.close()
print('sorting fails:', fails)
