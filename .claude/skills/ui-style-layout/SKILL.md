---
name: ui-style-layout
description: Style, layout and animation knowledge for Bloom Grid. Use before changing CSS, index.html markup, themes, phone or landscape layout, bottom sheets, menus, or any animation (CSS or canvas), and when the user reports that something looks wrong, is misplaced or stutters.
---

# UI: style, layout, animation

The general rules in `CLAUDE.md` apply (uncluttered, a UI change keeps behaviour, English and German together).

## Where things are

- `src/styles/app.css`: all CSS. `index.html`: all markup.
- `src/colour/theme.js`: every colour, as tokens. CSS gets them as variables, canvases read `theme`.
  Add a colour as a token in every preset, not as a literal in CSS.
- `src/ui/shell.js`: desktop sidebars, dropdowns, tool menu; `arrangeShell` moves nodes between
  desktop and phone. `src/ui/layout.js`: phone bottom sheets.
- `src/grid/renderer.js` (tiles, blooming), `src/grid/draw.js` (what a cell looks like).

## Layouts

| Layout | Media query |
| --- | --- |
| Desktop | `(min-width: 761px) and (min-height: 501px)`, or that width with a fine pointer |
| Phone, both ways | `(max-width: 760px), (pointer: coarse) and (max-height: 500px)` |
| Landscape phone, on top of the phone rules | `(pointer: coarse) and (max-height: 500px)` |

- The phone query is repeated in `src/core/ui.js` (`phone`). Change both together.
- The landscape block must stay after the phone block, it overrides it.
- Extra steps exist at 1150px and 700px height (desktop) and at 350px width.
- A narrow window (below 950px) has room for one sidebar only.

## Phone details

- Touch targets are at least 40px (browser tests check some). The landscape header uses 36px.
- `viewport-fit=cover` is set, so keep clear of `env(safe-area-inset-*)`: top and bottom in
  portrait, also left and right in landscape.
- A sticky button at the bottom of a sheet (`.row.apply`) must reach the edge. Bottom padding on the
  scrolling sheet lets content show through below it.
- Landscape has little height. The flower list still shows only about one row on low screens.
- German is longer: check `de-DE`, and see the `:lang(de)` rules at the end of the CSS.

## Animation

- Short, and only in answer to something the user did: CSS `appear` .14s, `slide-up` .18s, `tick`
  .22s, canvas bloom 170ms.
- `prefers-reduced-motion` turns all of them off; a new one must respect it too.
- Animate `transform` and `opacity` in CSS.
- A tap runs painting, redraw and panel updates in one task. On large grids this takes over 100 ms on
  a slow device, so never time an animation from the moment of the input. The bloom counts shown
  frames (`advanceBlooms`, at most `STEP_MS` per frame).
- For stutter, measure before changing: CPU throttling through CDP
  (`Emulation.setCPUThrottlingRate`), and a build with `--minify false` to read function names in a
  profile.

## Checking a change

Look at it, tests do not see misplaced things:

```bash
npm run build:test
python .claude/skills/ui-style-layout/screens.py <output folder outside the repo>
```

It saves portrait and landscape pictures of the main states, the landscape ones with a simulated
notch. Options: `--lang en-US`, `--no-notch`. Extend the script for other states (dialogs, dropdowns,
rotation). Then run `python tests/browser/run.py` and `npm run build`.

Emulated Chromium is not a real phone. If the user sees something that the pictures do not show, ask
for a screenshot.

The README pictures come from `npm run screenshots`; only when asked.
