# Bloom Grid

An unofficial flower layout planner for the game Petit Planet. Plan garden beds, blend colours,
work out what to breed next and tick off what you have planted.

Everything runs in your browser, with no server, account, tracking or external requests.

<!-- ![Bloom Grid with a planned garden](docs/screenshots/overview.png) -->

## Use it

There is no public website yet. With Node.js 22 or newer, build the app yourself:

```bash
npm ci
npm run build
```

Then open `dist-single/index.html` in your browser. It is a single standalone file.

## Features

### Garden

- Grids of up to 64 x 64 cells, and as many gardens as you like (new, rename, duplicate, delete)
- Paint, move, erase, inspect, and brush sizes from 1x1 to 3x3
- Shapes: rectangle, ellipse or triangle, filled or outlined
- Area selection: fill, erase, copy, paste, mirror, flip and rotate
- Ground tool: lay path and water like flowers, with an "Overwrite flowers" switch
- Undo and redo

### Flowers

- 93 flowers, each marked as owned or unowned
- Search, filter and sort the atlas by species, name or rarity; species and rarity groups can be folded
- Rarity (Common, Uncommon, Rare, Stellar) shown as icon frame and name
- Adjust any flower colour by hand or sample it from your own screenshot

### Colour gradients

- Sort a set of flowers into a rainbow, a smooth transition or light to dark
- Blend from one flower to another, with optional stops in between
- Vertical, horizontal or diagonal bands, rings or a snake path, with a preview before placing

<!-- ![Gradient tool](docs/screenshots/gradient.png) -->

### Breeding

- Every known cross, filtered to what you can breed now or do not own yet
- The full chain of crosses leading to a colour
- Place a pair of parents on the grid, or outline the neighbouring pairs already there

<!-- ![Breeding tab](docs/screenshots/breeding.png) -->

### Planting

- Planting mode: mark cells as planted and see what is still left

### Saving and sharing

Gardens are saved in your browser's local storage. The garden menu has:

- "Import garden": load a JSON export; existing gardens are kept
- "Export current garden" and "Export all gardens": save as JSON
- "Export PNG": a picture of the current garden with a flower legend

### Interface

- Works on desktop and phone
- Themes: dark, light, night garden, twilight or your own two colours
- A short guided tour on the first visit, also available from the garden menu
- A "Resources" dialog in the garden menu that lists the sources

<!-- ![Bloom Grid on a phone](docs/screenshots/phone.png) -->
<!-- ![Themes](docs/screenshots/themes.png) -->

## Resources

- [petit-helper](https://github.com/loneywork/petit-helper) by loneywork: flower names and species,
  most breeding pairs, sell prices, and the item icons the colours were measured from. Its MIT
  licence covers its code only; game data and icons belong to HoYoverse / COGNOSPHERE.
- petit-helper names these as its sources:
  - [CozyGameData](https://github.com/devilr33f/CozyGameData) by devilr33f (no licence is granted for
    the data)
  - [Starcove wiki](https://starcove.wiki) (icons)
  - [Miracle Parade](https://miracleparade.com/data/flower-breeding) (breeding pairs)
- Community guides: the Petunia pairs, marked as unconfirmed in `src/data/flowers.js`.
- Worked out for Bloom Grid:
  - Petal colours, measured from the item icons (cluster choice by eye)
  - Rarity tiers, taken from the sell price (2, 12, 48 and 240 Dough)
  - Frame colours, which are estimates
  - Flower symbols and icons, drawn by the app; no game artwork is included

The data is a snapshot and may become outdated with game updates. Colours can look different under
the game's lighting.

## Development

Requires Node.js 22 or newer.

```bash
npm ci
npm run dev          # local server
npm test             # unit tests (colour maths, breeding paths, shapes)
npm run build        # dist/ for hosting, dist-single/index.html standalone
npm run build:test   # dist-test/ with module exports on window, needed by the browser tests
```

Browser tests use Python and Playwright. Run them after `npm run build:test`:

```bash
pip install -r tests/browser/requirements.txt
python -m playwright install chromium
python tests/browser/run.py
```

They only cover Chromium with simulated phone sizes. Nothing has been tested on a real phone, Safari
or Firefox yet.

| Path | Contents |
| --- | --- |
| `src/core` | state, persistence, undo, shapes, breeding paths |
| `src/colour` | colour maths and gradients (no DOM access) |
| `src/grid` | cell drawing and the tiled grid renderer |
| `src/features` | tools and input |
| `src/ui` | toolbar, panels, dialogs, icons |
| `src/data` | flowers, rarities and breeding pairs |

## Disclaimer

This is a fan project. It is not affiliated with, endorsed by or sponsored by HoYoverse / COGNOSPHERE.
Petit Planet and related names are the property of their respective owners.

## Licence

The MIT licence in `LICENSE` applies to Bloom Grid's own code, not to game data or names.
The Nunito font is under the SIL Open Font License.
