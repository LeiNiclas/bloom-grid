# Bloom Grid

Unofficial flower layout planner for the game Petit Planet: a minimal, functional web app, dark by default with selectable themes.
Vanilla JavaScript (ES modules) and CSS, built with Vite. No framework, no backend, no external requests.
The one exception: on leiniclas.github.io, `src/core/visits.js` counts visits with GoatCounter.

## Working rules

- Code comments are in English. Texts of the app go through `t()` into `src/localization`, English
  and German together; never write them into the code.
- No emojis.
- Keep the UI uncluttered, especially on phones: few permanent controls, rarely used things in menus or folds.
- When asked for a UI change, do not change behaviour.
- `npm run build` must keep producing a working `dist-single/index.html`.

## Commands

```bash
npm ci
npm run dev          # local server
npm test             # unit tests (colour maths, breeding paths, shapes, translations)
npm run build        # dist/ for hosting, dist-single/index.html standalone
npm run build:test   # dist-test/ with module exports on window, needed by the browser tests
npm run screenshots  # redo the README pictures; only when asked, suggest it if they are outdated
```

Browser tests (Python, Playwright), run after `npm run build:test`:

```bash
pip install -r tests/browser/requirements.txt
python -m playwright install chromium
python tests/browser/run.py            # all, or e.g. `run.py tools layout`
```

They only cover Chromium with simulated phone sizes. On a real phone there has been one manual
check; Safari and Firefox are untested.

## Structure

- `index.html` markup of the whole app, `src/styles/app.css` all styles (desktop, phone, landscape)
- `src/core` state, persistence, undo, shapes, breeding paths, ground kinds (`ground.js`)
- `src/colour` colour maths and gradients (no DOM access)
- `src/grid` cell drawing and the tiled canvas renderer (keep large grids fast)
- `src/features` tools and input; `src/ui` toolbar, panels, dialogs, icons
- `src/data/flowers.js` flowers, rarities and breeding pairs
- `src/localization` `en.json` and `de.json` are the app's texts; `flowers/de.json` holds game names
  and is written by `node tools/flower-names.mjs` (downloads from petit-helper; do not edit it)

## Things to know

- Saved data lives in localStorage under `bloomGrid.v1`. Keep old saves and JSON exports loadable.
- Rarity tiers follow the sell price in the community data. The frame colours are approximations.
- The three Petunia pairs are unconfirmed.
- `index.html` holds the English text and names its key in `data-i18n*`; keep it equal to `en.json`
  (a unit test checks). Rarity and species keys stay English in data; show them through `RARITIES`
  and `speciesName()`.
- A cell holds a flower, path or water. Each ground kind is its own list in an arrangement (`paths`,
  `water`); go through `GROUNDS` in `src/core/ground.js` rather than naming the lists.
- Sources and licence texts are in the Resources dialog (`index.html`) and the README; keep the two
  in step. petit-helper's MIT licence covers its code only, never present game data as MIT.
- Every push to `main` deploys the website (`.github/workflows/pages.yml`) to
  https://leiniclas.github.io/bloom-grid/; `og:url` and `og:image` in `index.html` use that address.
- No game artwork: all flower symbols and icons are drawn by the app. Keep the fan project notice
  and both MIT copyright lines.
