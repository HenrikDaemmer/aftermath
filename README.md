# AFTERMATH

*Two players. One landscape. 100 years apart.*

![Past and future, stacked](docs/screenshot.png)

A local co-op 2D puzzle platformer for **CamHack 2026** (theme: **Mismatch**).
Player 1 lives in the **past** (top half of the screen), player 2 in the **future**
(bottom half). Whatever the past player does with their single-use items
reshapes the future instantly: a seed becomes a climbable oak, a wooden
bridge rots away, stone lasts. Both players must reach their exits.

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

## Controls

| | Past (top) | Future (bottom) |
| --- | --- | --- |
| Move | `A` `D` | `←` `→` |
| Jump / climb up | `W` | `↑` |
| Climb down / drop through branches | `S` | `↓` |
| Switch item | `Q` | |
| Use item | `E` | |

`R` resets the current level (items used in it come back).
`K` twice restarts the whole campaign. `Enter` continues after a level.
Progress is saved in `localStorage`, so a page refresh loses nothing.

## What is in the vertical slice

* Two simultaneous players with run, jump (coyote time + jump buffer) and climbing.
* Two stacked viewports, each with its own camera and physics world.
* A pure, deterministic **timeline engine**: the future is always re-derived from
  the level plus the past player's interventions, never edited directly.
* Three items: **Oak Seed** (sapling → climbable oak with walkable canopy),
  **Wooden Planks** (bridge → rotten stumps), **Stone Blocks** (bridge → mossy bridge).
* Level 1 *The Crossing* (tutorial) and a placeholder sandbox level.
* Persistent campaign inventory, level reset, campaign restart, level completion.
* Change feedback: time ripple, flash, grow/crumble animations, story toasts,
  ghost preview of where an item will go (green = allowed, red = not here).

## Working together

- Pull before you start: `git pull --rebase`
- Work on a branch: `git checkout -b <name>/<feature>`
- Push and open a PR (or merge to `main` if moving fast): `git push -u origin HEAD`
- Never commit secrets — put them in `.env` (ignored by git) and share them privately.
- Who owns which folder: see [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).

## Docs

* [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): modules, data flow, shared interfaces.
* [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md): who owns what, how to add an item or a level, Git workflow.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds and
publishes to GitHub Pages. One-time setup: **Settings → Pages → Source: GitHub Actions**.
(Pages on a private repo needs a paid GitHub plan; otherwise make the repo public
or import it on Vercel: framework *Vite*, output `dist`, no other config.)
