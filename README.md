# Bloom Grid

An unofficial flower layout planner for the game Petit Planet. Plan garden beds on a grid of up to
64 x 64 cells, build colour gradients, lay paths and water and tick off what you have already planted.

Everything runs in your browser. There is no server, no account and no tracking; layouts are saved
in the browser's local storage and can be exported as JSON or PNG.

## Features

- 93 flowers with owned / unowned state
- Sort the atlas and the list of placed flowers by species, name or rarity
- Breeding tab: every cross, what you can breed now, the path to rare colours, place a pair on the grid
- Paint, move, erase, inspect, area selection, copy, mirror and rotate
- Gradient tool: rainbow sorting and blending between flowers in the OKLab colour space
- Path and water, placed like flowers with brush, shapes and area fill
- Planting mode, multiple arrangements, undo and redo
- Rarity (Common, Uncommon, Rare, Stellar) shown as icon frame and name
- Brush sizes 1x1 to 3x3 and a shape tool (rectangle, ellipse, triangle; filled or outline)
- Full breeding chain for every flower, and a "still to plant" list in planting mode
- Short guided tour on the first visit, also in the garden menu
- Themes: dark, light, night garden, twilight or your own two colours
- Works on desktop and phone

## Development

Requires Node.js 22 or newer.

```bash
npm ci
npm run dev        # local development server
npm test           # unit tests for the colour logic
npm run build      # dist/ for hosting, dist-single/index.html as one standalone file
```

`npm run build:test` creates `dist-test/`, which exposes module exports on `window` for browser tests. Run those with
`python tests/browser/run.py` (needs Python with Playwright, see `tests/browser/requirements.txt`).

## Layout

| Path | Contents |
| --- | --- |
| `src/core` | state, persistence, undo history |
| `src/colour` | colour maths and gradient algorithms (no DOM access) |
| `src/grid` | cell drawing and the tiled grid renderer |
| `src/features` | tools: input, editing, clipboard, planting, import and export |
| `src/ui` | toolbar, sidebars, flower atlas, gradient panel, dialogs |
| `src/data` | flower data |

## Data and credits

- The three Petunia pairs come from community guides and are marked as unconfirmed.
- Flower names and the other breeding pairs come from community-extracted game data in
  [loneywork/petit-helper](https://github.com/loneywork/petit-helper) (MIT License,
  Copyright (c) 2026 loneywork).
- Colours were measured from in-game item icons. Lighting in the game can differ; the app can
  sample colours from your own screenshots.
- No game artwork is included. All flower symbols are drawn by the app.
- The data is a snapshot and may become outdated with game updates.

## Disclaimer

This is a fan project. It is not affiliated with, endorsed by or sponsored by HoYoverse.
Petit Planet and related names are the property of their respective owners.

## License

MIT, see `LICENSE`. The Nunito font is under the SIL Open Font License. Flower data from loneywork/petit-helper (MIT, (c) 2026 loneywork).
