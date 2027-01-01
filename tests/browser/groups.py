"""Folding the species and rarity groups of the atlas, per sort mode, also while filtering and after a reload."""
from config import APP
import helpers  # noqa: F401
from playwright.sync_api import sync_playwright

fails = []
def check(name, ok, info=''):
    if not ok:
        fails.append(name)
        print('FAIL', name, info)

ROWS = "[...document.querySelectorAll('#list .flower')].map(r => r.dataset.id)"
HEADS = "[...document.querySelectorAll('#list .species b')].map(b => b.textContent)"
CLOSED = "[...document.querySelectorAll('#list .species')].filter(h => h.querySelector('button.fold').getAttribute('aria-expanded') === 'false').map(h => h.querySelector('b').textContent)"
DISABLED = "[...document.querySelectorAll('#list .species button.fold')].map(b => b.disabled)"
STORED = "JSON.parse(localStorage.getItem('bloomGrid.ui')).collapsed"

def fold(group):
    pg.click(f'#list .species:has(b:text-is("{group}")) button.fold')

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1400, 'height': 900}); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(APP)
    ev = pg.evaluate
    lilies = ev("[...BY_ID.values()].filter(f => f.species === 'Lily').map(f => f.id)")
    common = ev("[...BY_ID.values()].filter(f => f.rarity === 0).length")

    check('every species has a fold button', pg.locator('#list .species button.fold').count() == len(ev(HEADS)) == 14)
    check('all groups start open', ev(CLOSED) == [] and len(ev(ROWS)) == 93 and not any(ev(DISABLED)), ev(CLOSED))
    pg.click('#list .flower[data-id=white-lily] .own')

    fold('Lily')
    rows = ev(ROWS)
    check('a click collapses the group', ev(CLOSED) == ['Lily'] and len(rows) == 93 - len(lilies) and not set(rows) & set(lilies), len(rows))
    check('the heading stays', ev(HEADS)[0] == 'Lily' and len(ev(HEADS)) == 14, ev(HEADS))
    fold('Lily')
    check('a second click expands it', ev(CLOSED) == [] and len(ev(ROWS)) == 93)
    fold('Lily')
    check('collapsed species is stored', len(ev(STORED)['species']) == 1 and not ev(STORED).get('rarity'), ev(STORED))

    pg.select_option('#atlasSort', 'rarity')
    check('rarity has its own state', ev(CLOSED) == [] and len(ev(ROWS)) == 93, ev(CLOSED))
    fold('Common')
    check('a rarity group collapses', ev(CLOSED) == ['Common'] and len(ev(ROWS)) == 93 - common, len(ev(ROWS)))
    check('both modes are stored', [len(ev(STORED)[k]) for k in ('species', 'rarity')] == [1, 1], ev(STORED))

    pg.select_option('#atlasSort', 'name')
    check('by name shows everything', ev(HEADS) == [] and len(ev(ROWS)) == 93 and pg.locator('#list button.fold').count() == 0)
    pg.select_option('#atlasSort', 'species')
    check('species state comes back', ev(CLOSED) == ['Lily'] and len(ev(ROWS)) == 93 - len(lilies), ev(CLOSED))

    # Any search or filter shows all matches and locks the folding.
    def filtered(label, count):
        rows = ev(ROWS)
        check(f'{label} shows all matches', len(rows) == count, len(rows))
        check(f'{label} disables folding', ev(DISABLED) and all(ev(DISABLED)), ev(DISABLED))
    def restored(label):
        check(f'clearing {label} restores the folds', ev(CLOSED) == ['Lily'] and len(ev(ROWS)) == 93 - len(lilies) and not any(ev(DISABLED)), ev(CLOSED))

    pg.fill('#search', 'white lily')
    filtered('search', 1)
    pg.fill('#search', '')
    restored('search')
    pg.select_option('#filterSpecies', 'Lily')
    filtered('species filter', len(lilies))
    pg.select_option('#filterSpecies', '')
    restored('species filter')
    pg.select_option('#filterOwned', 'owned')
    filtered('owned filter', 1)
    pg.select_option('#filterOwned', 'all')
    restored('owned filter')
    check('filtering keeps the stored folds', [len(ev(STORED)[k]) for k in ('species', 'rarity')] == [1, 1], ev(STORED))

    pg.click('[data-panel=breeding]')
    check('breeding headings are unaffected', pg.locator('#breedList .species').count() > 0 and pg.locator('#breedList button.fold').count() == 0)

    pg.wait_for_timeout(400); pg.reload()
    check('species fold survives a reload', ev(CLOSED) == ['Lily'] and len(ev(ROWS)) == 93 - len(lilies), ev(CLOSED))
    pg.screenshot(path='groups-desktop.png')
    pg.select_option('#atlasSort', 'rarity')
    check('rarity fold survives a reload', ev(CLOSED) == ['Common'] and len(ev(ROWS)) == 93 - common, ev(CLOSED))

    check('no page errors', not errors, errors)
    b.close()
print('groups fails:', fails)
