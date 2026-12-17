# Profile README design

The README is a stack of animated SVG cards, everything made of squares like the contribution graph.
Cards are generated, never drawn by hand. `profile/config.json` is the only file to edit.

## Pipeline

| File | Role |
|---|---|
| `profile/config.json` | name, role, about commits, stack, projects, links, colours |
| `profile/fetch.mjs` | GitHub GraphQL (needs `GITHUB_TOKEN`) -> `profile/data/github.json` (git-ignored). No token: exits quietly, cards use labelled sample data |
| `profile/render.mjs` | draws every card in light and dark into `profile/cards/`, writes `README.md` |
| `profile/preview.mjs` | local preview of the README, light and dark, at GitHub's width (`npm run preview`) |
| `.github/workflows/profile-cards.yml` | daily, manual, and on pushes to `profile/` (not `profile/cards/`) |

Never edit `README.md` or `profile/cards/` by hand: render overwrites them.

## Rules

- Cards are loaded as images by GitHub: no JavaScript, no hover, no external files, CSS keyframes only.
- JetBrains Mono is embedded per card as base64, subset to the characters that card uses.
- Each project and each link is its own card wrapped in a link (SVG has no clickable parts). Private repos are not linked.
- Every card loops every 12 to 14 s: squares ripple in, hold, clear, rebuild. The resting state (and `prefers-reduced-motion`) is the finished card.
- Never invent numbers. No fetched data = sample data + a "Sample data" label.

## Colours (light / dark)

Card `#EEF4FB` / `#090E14`, border `#CFDCEA` / `#1A2634`, text `#0B1624` / `#EEF4FB`, muted `#55697F` / `#8FA3BA`.
Squares, empty to full: `#DDE7F1 #BBD3F5 #78A8F0 #1470E1 #0B3F9A` / `#0F1822 #0D2A5A #124A9A #1470E1 #5AA2FF`.
To change the accent, rebuild these five shades in `theme` of the config.

## Sizes

Full width 1280 (header 420 high), half width 630 (shown at 49%), link buttons 300x96 (shown at 23%).

## Adding a project

Add an entry to `projects` in the config (`private: true` for a repo that is not public, so it is not linked), then `npm run render`.

## Legacy

`tools/make-card.py` and `assets/` made the previous PNG project cards. The README no longer uses them.
