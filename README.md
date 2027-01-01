# <img src="docs/banner.png" alt="Bloom Grid" width="100%">

An unofficial flower layout planner for the game Petit Planet. Plan garden beds, blend colours,
work out what to breed next and tick off what you have planted.

Everything runs in your browser, with no server, account, tracking or external requests.

![Bloom Grid with a planned garden](docs/screenshots/overview.png)

## Use it

Open it in the browser: **<https://leiniclas.github.io/bloom-grid/>**

To use it without the website, build it yourself with Node.js 22 or newer:

```bash
npm ci
npm run build
```

Then open `dist-single/index.html` in your browser. It is a single standalone file.

## Controls

Pick a flower in the atlas, then click or tap the grid.

With a mouse:

- Click or drag to use the current tool; Shift-drag fills a rectangle (Paint and Ground)
- Right-click erases, Alt-click picks the flower under the pointer
- In the Shape tool, Shift keeps a square or circle

On a touch screen:

- Tap or drag to use the current tool
- Fill changes the connected area of the same flower, path, water or empty cells; tick "Gradient" to lay a colour gradient into it
- Long-press a flower for details
- Move and zoom with two fingers
- Move tool: tap to pick up, tap again to put down, or drag

Keyboard:

| Key | Action |
| --- | --- |
| I, B, V, E | Inspect, Paint, Move, Erase |
| S, F, P, M, G | Shape, Fill, Ground, Area, Plant |
| Arrow keys, then Enter or Space | Move the grid cursor and use the tool (the grid must have the focus) |
| Delete or Backspace | Erase the cell or the selected area (not in Plant mode; the grid must have the focus) |
| Ctrl+Z, Ctrl+Y or Ctrl+Shift+Z | Undo, redo |
| Ctrl+C, Ctrl+V | Copy the selected area, paste |
| `[` and `]` | Show or hide the atlas and the side panel |
| Esc | Cancel or close |

On a Mac, use Cmd instead of Ctrl. Tool keys work while no text field or dialog has the focus.

## Features

### Garden

- Grids of up to 64 x 64 cells, and as many gardens as you like (new, rename, duplicate, delete)
- Paint, move, erase, inspect, and brush sizes from 1x1 to 3x3
- Shapes: rectangle, ellipse or triangle, filled or outlined
- Fill tool for connected areas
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

![Gradient tool](docs/screenshots/gradient.png)

### Breeding

- Every known cross, filtered to what you can breed now or do not own yet
- The full chain of crosses leading to a colour
- Place a pair of parents on the grid, or outline the neighbouring pairs already there

![Breeding tab](docs/screenshots/breeding.png)

### Planting

- Planting mode: mark cells as planted and see what is still left

![Planting mode](docs/screenshots/planting.png)

### Saving and sharing

Gardens, owned flowers and custom colours are saved in your browser's local storage. Nothing is
uploaded. This means:

- Another browser or device starts empty, and so may a copy of the app opened from another place.
- Clearing the browser's site data deletes your gardens.
- To back up or move them, use "Export all gardens" and then "Import garden" on the other side.
  Importing adds gardens and merges owned flowers; it does not delete anything.

The garden menu has:

- "Import garden": load a JSON export; existing gardens are kept
- "Export current garden" and "Export all gardens": save as JSON
- "Export PNG": a picture of the current garden with a flower legend

### Interface

- Works on desktop and phone
- English and German, chosen in the garden menu; the browser's language decides at first
- Themes: light, pastel petals, ice crystal, dark, night garden, twilight or your own two colours
- A short guided tour on the first visit, also available from the garden menu
- A "Resources" dialog in the garden menu that lists the sources

<img src="docs/screenshots/phone.png" alt="Bloom Grid on a phone" width="300">

![The six themes side by side: light, pastel petals, ice crystal, dark, night garden and twilight](docs/screenshots/themes.png)

## Resources

- [petit-helper](https://github.com/loneywork/petit-helper) by loneywork: flower names and species
  (also in German, from the game texts), most breeding pairs, sell prices, and the item icons the colours were measured from. Its MIT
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
npm test             # unit tests (colour maths, breeding paths, shapes, translations)
npm run build        # dist/ for hosting, dist-single/index.html standalone
npm run build:test   # dist-test/ with module exports on window, needed by the browser tests
```

Browser tests use Python and Playwright. Run them after `npm run build:test`:

```bash
pip install -r tests/browser/requirements.txt
python -m playwright install chromium
python tests/browser/run.py
```

They only cover Chromium with simulated phone sizes. On a real phone it has had one manual check;
Safari and Firefox are untested.

| Path | Contents |
| --- | --- |
| `src/core` | state, persistence, undo, shapes, breeding paths |
| `src/colour` | colour maths and gradients (no DOM access) |
| `src/grid` | cell drawing and the tiled grid renderer |
| `src/features` | tools and input |
| `src/ui` | toolbar, panels, dialogs, icons |
| `src/data` | flowers, rarities and breeding pairs |
| `src/localization` | the texts of the app and the flower names per language |

## Disclaimer

This is a fan project. It is not affiliated with, endorsed by or sponsored by HoYoverse / COGNOSPHERE.
Petit Planet and related names are the property of their respective owners.

## Licence

The MIT licence in `LICENSE` applies to Bloom Grid's own code, not to game data or names.
The Nunito font is under the SIL Open Font License.
