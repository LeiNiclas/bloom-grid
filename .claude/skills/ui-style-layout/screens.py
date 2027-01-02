"""Pictures of the main phone and desktop states, from the build of `npm run build:test`.

python .claude/skills/ui-style-layout/screens.py OUT [--lang en-US] [--no-notch]
"""
import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

BUILD = Path(__file__).resolve().parents[3] / 'dist-test' / 'index.html'
PHONES = {'portrait': (390, 760), 'landscape': (844, 340), 'landscape-low': (740, 300)}
NOTCH = {'left': 47, 'right': 47, 'bottom': 21}
# What to tap on a phone, starting from a freshly loaded app.
STATES = {
    'main': [],
    'tools': ['#toolBtn'],
    'menu': ['#menuBtn'],
    'flowers': ['#brushChip'],
    'gradient': ['#panelBtn'],
    'breeding': ['#panelBtn', '[data-panel=breeding]'],
}

args = argparse.ArgumentParser()
args.add_argument('out', type=Path)
args.add_argument('--lang', default='de-DE')
args.add_argument('--no-notch', action='store_true')
args = args.parse_args()
args.out.mkdir(parents=True, exist_ok=True)


def open_app(browser, notch=False, **device):
    context = browser.new_context(locale=args.lang, **device)
    page = context.new_page()
    page.on('pageerror', lambda e: print('page error:', e))
    if notch:
        context.new_cdp_session(page).send('Emulation.setSafeAreaInsetsOverride', {'insets': NOTCH})
    page.goto(BUILD.as_uri())
    page.wait_for_timeout(500)
    if page.locator('#tour[open]').count():
        page.keyboard.press('Escape')
    return context, page


def shoot(page, name):
    page.wait_for_function("document.getAnimations().every(a => a.playState !== 'running')")
    page.screenshot(path=args.out / f'{name}.png')


with sync_playwright() as p:
    browser = p.chromium.launch()
    for size, (width, height) in PHONES.items():
        for state, taps in STATES.items():
            context, page = open_app(browser, notch=size != 'portrait' and not args.no_notch,
                                     viewport={'width': width, 'height': height},
                                     device_scale_factor=1.5, has_touch=True, is_mobile=True)
            for selector in taps:
                page.tap(selector)
            shoot(page, f'{size}-{state}')
            context.close()
    context, page = open_app(browser, viewport={'width': 1440, 'height': 900})
    shoot(page, 'desktop-main')
    browser.close()
print('saved to', args.out)
