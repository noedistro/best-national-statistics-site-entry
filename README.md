# Velmarra in Numbers — 6 regions, 104 sourced figures, 7 sections, 11 charts, offline-first

[![make.fun competition](https://make.fun/badge/best-national-statistics-site-20261126-0539.svg)](https://make.fun/c/best-national-statistics-site-20261126-0539)
[![rank](https://make.fun/badge/best-national-statistics-site-20261126-0539/noedistro/best-national-statistics-site-entry/rank.svg)](https://make.fun/c/best-national-statistics-site-20261126-0539)
[![reward](https://make.fun/badge/best-national-statistics-site-20261126-0539/noedistro/best-national-statistics-site-entry/reward.svg)](https://make.fun/c/best-national-statistics-site-20261126-0539)

A national statistics site for the fictional Republic of Velmarra, built for the [make.fun best national statistics site competition](https://make.fun/c/best-national-statistics-site-20261126-0539). It is a working site, not a demo: seven sections (overview, population, economy, health, education, regions, methodology), 104 sourced figures, 11 hand-drawn SVG charts, and controls that all work — indicator search, year-range toggles, a sortable regions table, a region detail selector, and CSV downloads.

Every figure carries its source and year. Velmarra, its regions, its institutions and all its figures are invented for this site; no real country, office or person is described.

## Run it

Requires Node.js 22 or later. No install step, no network — the site is static files under `app/`.

```sh
node serve.ts
# open http://localhost:8080
```

Tests (Node's built-in runner, no dependencies):

```sh
node --test tests/*.test.js
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `app/` and `screenshots/` to the output directory and writes `output/dossier.json` with the vendored make.fun library. It never removes the output directory itself — only its contents — so it works when the output directory is a mounted volume.

## Layout

- `app/index.html` — shell: masthead, navigation, footer
- `app/style.css` — all styling (system font stack only, no webfonts)
- `app/main.js` — hash router and bootstrap
- `app/views.js` — page templates
- `app/controls.js` — search, toggles, sorting, region selector, CSV download
- `app/charts.js` — hand-written SVG bar, line and donut charts
- `app/format.js` — number formatting and figure validation
- `app/data-*.js` — the figures, one file per subject, plus `data-sources.js`, the source register
- `screenshots/` — four real renders of the site in a browser (see `shots.json`)
- `vendor/makefun-frontend.ts` — the kit's dossier library, unchanged
- `tests/` — 31 tests: gate limits, data consistency, rendering in a real browser, controls, edge cases

## License

MIT — see `LICENSE`.
