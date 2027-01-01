# Contributing to Bloom Grid

Thanks for helping! Bug reports, ideas, corrected flower data and translations are all welcome.

## Reporting a bug or suggesting a feature

Open an issue. For a bug, say what you did, what you expected and what happened, and name your
browser and device. A screenshot or an exported garden helps.

For anything larger than a small fix, please open an issue before you write code.

## Setting up

See [Development](README.md#development) in the README.

## Rules

- Vanilla JavaScript and CSS: no framework, no backend, no external requests
- Code comments in English, no emojis
- Keep the interface uncluttered, especially on phones
- Saved gardens and JSON exports from older versions must still load
- No game artwork: symbols and icons are drawn by the app

## Translations

Texts are in `src/localization`, one file per language.

- Fixing a translation: change only that language's file.
- Keep placeholders such as `{name}` and the HTML tags inside a text. `npm test` reports missing ones.
- Flower names come from the game texts; do not edit `src/localization/flowers` by hand.

### Adding a language

`xx` stands for the two-letter code browsers use, such as `fr`.

1. Copy `src/localization/en.json` to `src/localization/xx.json` and translate the values, not the
   keys.
2. Add `xx` to `LANGUAGES` in `tools/flower-names.mjs` and run `node tools/flower-names.mjs`. It
   writes `src/localization/flowers/xx.json`. If it reports a species without a name, add one to
   `SPECIES_BY_HAND`. A few game files use other codes (`jp`, `kr`, `chs`, `cht`); for those the
   script needs a small change first.
3. In `src/core/i18n.js`, import both files and add them to `TEXTS`, `GAME` and `LANGUAGES`.
4. Run `npm test`, then look through the app on a narrow screen. Longer words may need a style rule
   like the `:lang(de)` ones at the end of `src/styles/app.css`.

## Flower data

Say where a value comes from (in-game screenshot, wiki, community guide).

## Pull requests

- One topic per pull request
- `npm test` and `npm run build` pass; run the browser tests if you changed the interface
- For visible changes, add a screenshot

## Licence

Contributions are released under the MIT licence of this project.
