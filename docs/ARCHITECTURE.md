# Architecture

Goal: two people can work for 24 hours without stepping on each other, and a
new item or level never requires touching player movement or rendering.

## One rule

**The future is a pure function of the past.**

```
LevelDef + Revisions + Intervention[]  ──resolveWorlds()──►  { past: WorldState, future: WorldState }
         ▲                                                   │
         │ campaign state (the only mutable game state)      ▼
   CampaignStore ◄── Session ──events──►  EraScene ×2 (render + physics),  UIScene
```

* `CampaignStore` holds the only authoritative state: level index, committed
  inventory, the interventions made in the current level, and the history
  revisions the future player made in it.
* `resolveWorlds()` rebuilds both eras from scratch every time an item is used.
  It is deterministic and has no Phaser dependency, so it is unit-tested in Node.
* `WorldView` diffs old vs new world by entity id and animates what changed.
  The physics layer only reads each entity's `collision` type.

## Modules

```
src/
├─ shared/        CONTRACTS: types.ts, constants.ts, tiny helpers      (both, change with care)
├─ core/          ENGINE: Phaser scenes, player, controls, rendering   (Lane A)
│   ├─ BootScene      placeholder textures (swap for real art here)
│   ├─ MenuScene      title screen
│   ├─ EraScene       one era: camera viewport, physics, player, hazards, exits, item use
│   ├─ WorldView      draws a WorldState, owns static bodies, animates diffs
│   ├─ Player         run / jump / climb, no game rules
│   ├─ controls       key bindings
│   ├─ display        crisp high-DPI rendering: RENDER_SCALE, camera zoom, text style helper
│   └─ render         procedural drawing per VisualShape, era colour grading, backgrounds
├─ ui/            UIScene: HUD, hotbar, toasts, tutorial, chronicle end screen (Lane A)
│   ├─ HistoryBook    parchment page with inline editable phrases + option picker
│   └─ sfx            tiny Web Audio sound effects (no files)
├─ game/          Session: glue between logic and scenes, Phaser-free  (Lane B)
├─ timeline/      TIMELINE ENGINE                                      (Lane B)
│   ├─ resolve        level + interventions -> past & future
│   ├─ history        facts, history choices, fates, consequences, chronicle (pure)
│   ├─ rules/*.ts     cross-entity interactions, auto-registered
│   ├─ diff           what appeared / vanished
│   └─ placement      PlacementContext for item rules
├─ items/         ITEM SYSTEM                                          (Lane B owns registry; anyone adds files)
│   ├─ defs/*.ts      one file per item (+ the entity kinds it creates), auto-registered
│   └─ kinds/*.ts     terrain and decor kinds used by levels
├─ levels/        LEVEL SYSTEM                                         (anyone adds files)
│   └─ defs/*.ts      one file per level, auto-registered, sorted by `order`
├─ campaign/      CampaignStore + starting inventory                   (Lane B)
└─ main.ts        Phaser config                                        (Lane A)
public/assets/    sprites, tiles, audio                                (Lane A)
```

## Shared interfaces (src/shared/types.ts)

| Type | Produced by | Consumed by | Purpose |
| --- | --- | --- | --- |
| `LevelDef`, `LevelEntity` | levels/defs | timeline, core (size, spawns, exits) | Data-only level |
| `Intervention` | CampaignStore | timeline, items | One use of an item: item id, position, facing, order |
| `ItemDef` | items/defs | Session, timeline, UI | `canPlace(ctx)` + `create(iv)` + name/icon/story |
| `EntityKindDef` | items/defs, items/kinds | timeline | Collision, visuals, tags and `age()`: what 100 years does to it |
| `TimelineRule` | timeline/rules | timeline | Interactions between entities / environment |
| `EntityInstance` | levels, items, aging, rules | timeline | Raw entity: id, kind, rect, tags, props |
| `EntityState` | timeline | core | Resolved entity: + `collision` + `visual` + label |
| `WorldState` | timeline | core, Session | Everything an era scene needs to draw and collide |
| `PlacementContext` | timeline/placement | items | Read-only questions about the past world when placing |
| `CampaignState` | CampaignStore | Session, UI | Persisted progress |

`CollisionType` (`solid | platform | climbable | hazard | none`) and `VisualSpec`
are the whole contract between content and engine. New behaviour that fits
those types needs zero engine changes. If an idea needs a new collision type
(e.g. `bouncy`, `wind`), that is the one moment the engine owner gets involved.

## How the future is computed

0. **History** = level entities with each history record's chosen variant applied
   (variants add or remove baseline entities, or change the environment).
1. **Past** = level entities with `era` `both` or `past`, plus `item.create(iv)` for each intervention.
2. **Age**: every past entity goes through its kind's `age()` (default: unchanged).
   Sapling → oak trunk + canopy. Wood bridge → rotten stumps. Stone → mossy stone.
   Entities authored `era: 'past'` are dropped; `era: 'future'` ones are added.
3. **History** (`level.history`, see below) edits the future: fate states and effects.
4. **Rules** run in `order` over the aged list and the environment (`env.temperature`,
   `env.waterLevel`, …). Example: `warming-melts-ice` turns ice into water when warm.
5. Each instance is resolved against its kind into an `EntityState`.

History books themselves are added to the future as `history-book` entities.

## How the future changes the past (history books)

Causality must not loop, so the future never edits the past directly. Instead
the future player changes **which version of history is true**. A
`HistoryRecord` on the level has `variants`; variant 0 is the original. The
chosen variant changes the level's baseline, so the past changes, and the
future is re-derived from that new past like always. Example: rewriting
"Nobody found a way up Raven Cliff" to "Villagers carved steps" adds stone
steps to the past, and because stone lasts they exist in the future too.

Good records have trade-offs: "the dam was built" floods the valley but
powers the mill; "the forest was protected" keeps trees but blocks the road.

Keep it deterministic: no `Math.random()`, no time, no reading outside the context.

## Historical causality (`level.history`, timeline/history.ts)

The two players have different powers:

* **Past player = physical events.** Items create facts: planted, built, hidden.
* **Future player = how society reacted.** Chronicle passages on lecterns
  contain editable phrases ("post-war reconstruction prioritised
  {recon}"). Choosing an option changes **only the future**, never the past,
  so there are no paradoxes.

All of it is data in the level file and evaluated by pure functions:

```
facts    = level.history.facts     evaluated on interventions     keyInGuardian: true
choices  = level.history.variables chosen option per variable     war: 'crypt'
fates    = level.history.fates     first matching rule per subject guardian: 'vault'
changes  = fate states + effects   WorldChange {add, remove}       applied to the future draft
chronicle= level.history.chronicle entries whose condition matches  vague in play, full at the end
```

* A `HistoryCondition` combines `choice`, `fact`, `fate`, `any` and `not`.
  Effects that need an item **and** a choice ("the key is in the Guardian and
  the Guardian went to the city") are how combination puzzles are written.
* Map every combination onto 3-4 hand-made **fate states** instead of
  simulating. `npm run level:report` prints the full outcome table.
* The chosen option index is stored in the existing `revisions` map, keyed by
  variable id, so saves and `resolveWorlds()` are unchanged.
* `revealConsequences` (per level): the tutorial shows ripples, the 2026
  preview and story toasts; puzzle levels apply past-caused changes to the
  future silently, so players have to notice and deduce.
* Clues belong in the world (plaques, posters, graffiti: `plaque` entities
  with `props.text`), not in the book.
* `years`, `grants`, `tutorial` and `exitRequires` (e.g. the future player
  must carry a picked-up key) are further optional level fields.

Adding a new historical variable or a new history level needs no engine,
movement or rendering changes.

## Why two scenes

Each era is its own `EraScene` (keys `past`, `future`) with its own camera
viewport and arcade physics world. Players can never collide across eras by
accident, cameras follow independently, and levels can be wider than the
screen. The `Session` singleton is the only shared object.
