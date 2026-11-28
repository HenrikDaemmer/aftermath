# AFTERMATH

*Two players. One landscape. 100 years apart.*

![Past and future, stacked](docs/screenshot.png)

A local co-op 2D puzzle platformer for **CamHack 2026** (theme: **Mismatch**).
Player 1 lives in the **past** (top half of the screen), player 2 in the **future**
(bottom half). Whatever the past player does with their single-use items
reshapes the future instantly: a seed becomes a climbable oak, a wooden
bridge rots away, stone lasts. The future player can **rewrite history books**,
which changes what always existed in the past. Both players must reach their exits.

## Run it locally

Needs Node 20+ (22 recommended).

```bash
git clone https://github.com/HenrikDaemmer/aftermath.git
cd aftermath
npm install
npm run dev          # http://localhost:5173  (add ?debug to see physics bodies)
```

Other scripts:

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests for the timeline engine and campaign state (Vitest) |
| `npm run test:watch` | Same, re-runs on save |
| `npm run typecheck` | TypeScript only |
| `npm run build` | Typecheck + production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run level:report` | Regenerate `docs/level-report.md` (text maps of every level, see below) |

## Controls

| | Past (top) | Future (bottom) |
| --- | --- | --- |
| Move | `A` `D` | `←` `→` |
| Jump / climb up | `W` | `↑` |
| Climb down / drop through branches | `S` | `↓` |
| Switch item | `Q` | |
| Use item | `E` | |
| Rewrite a history book (stand at it) | | `Enter` |

`R` resets the current level (items used in it come back).
`K` twice restarts the whole campaign. `Enter` continues after a level.
Progress is saved in `localStorage`, so a page refresh loses nothing.

## What is in the vertical slice

* Two simultaneous players with run, jump (coyote time + jump buffer) and climbing.
* Two stacked viewports, each with its own camera and physics world.
* A pure, deterministic **timeline engine**: the future is always re-derived from
  the level plus the past player's interventions, never edited directly.
* History books: the future player rewrites a chronicle and the past changes.
* Three items: **Oak Seed** (sapling → climbable oak with walkable canopy),
  **Wooden Planks** (bridge → rotten stumps), **Stone Blocks** (bridge → mossy bridge).
* Level 1 *The Crossing* (tutorial, needs both directions of time) and a placeholder sandbox level.
* Persistent campaign inventory, level reset, campaign restart, level completion.
* Change feedback: time ripple, flash, grow/crumble animations, story toasts,
  ghost preview of where an item will go (green = allowed, red = not here).

## Working together

- Pull before you start: `git pull --rebase`
- Work on a branch: `git checkout -b <name>/<feature>`
- Push and open a PR (or merge to `main` if moving fast): `git push -u origin HEAD`
- Never commit secrets — put them in `.env` (ignored by git) and share them privately.
- Who owns which folder: see [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).

## Get another model to judge the levels

`npm run level:report` writes [docs/level-report.md](docs/level-report.md): the rules,
jump limits, items, history books, design notes and text maps of every level in both
eras, before and after its example solution. It ends with review questions. Paste
the file into any LLM (or point it at the repo) and ask it to critique the levels.

## Docs

* [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): modules, data flow, shared interfaces.
* [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md): who owns what, how to add an item or a level, Git workflow.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds and
publishes to GitHub Pages. One-time setup: **Settings → Pages → Source: GitHub Actions**.
(Pages on a private repo needs a paid GitHub plan; otherwise make the repo public
or import it on Vercel: framework *Vite*, output `dist`, no other config.)
