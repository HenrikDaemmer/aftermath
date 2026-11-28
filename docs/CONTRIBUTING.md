# Working together

## Ownership (to keep merge conflicts near zero)

Two lanes. Swap them if it suits you better; just agree once.

| Lane | Owns | Typical work |
| --- | --- | --- |
| **A: Engine & feel** | `src/core/`, `src/ui/`, `src/main.ts`, `public/assets/` | movement feel, rendering, art & audio, animations, HUD, menus, onboarding, new collision types |
| **B: Rules & content** | `src/timeline/`, `src/items/registry.ts`, `src/campaign/`, `src/game/` | timeline engine, interaction rules, inventory logic, tests |
| **Both** | `src/items/defs/`, `src/items/kinds/`, `src/levels/defs/` | one file per item / level, so parallel work does not collide |
| **Both, with a heads-up** | `src/shared/` | only add optional fields; announce breaking changes in chat first |

Suggestion: Jan takes Lane B (pure TypeScript logic with tests), DS takes
Lane A (what the audience sees). Level and item design is shared.

## Git workflow

* `main` must always run. Short-lived branches: `a/<thing>` or `b/<thing>`.
* Small PRs or direct pushes for files you own; PR for `src/shared/`.
* Before pushing: `npm test && npm run build`.
* Pull often: `git pull --rebase`.

## Add an item (no engine changes)

Create `src/items/defs/<item>.ts`. It is registered automatically.

```ts
import type { EntityKindDef, ItemDef } from '../../shared/types';

export const item: ItemDef = {
  id: 'fungi',
  name: 'Fungi Spores',
  description: 'Eats wood. Slowly.',
  icon: { color: 0xc9a0dc, glyph: '🍄' },
  story: 'Spores settled in. A century later, the wood is gone.',
  canPlace: (ctx) => (ctx.onGround ? null : 'Land first'),
  create: (iv) => [{ id: `${iv.id}:spores`, kind: 'spores', x: iv.x - 10, y: iv.y - 8, w: 20, h: 8 }],
};

export const kinds: EntityKindDef[] = [
  { kind: 'spores', label: 'spores', collision: 'none', visual: { shape: 'sprout', color: 0xc9a0dc } },
];
```

Then add its id to `STARTING_INVENTORY` in `src/campaign/config.ts`.

* **Changes only itself over 100 years?** Give its kind an `age()` function.
* **Affects other things or the environment?** Add a rule in
  `src/timeline/rules/<rule>.ts` exporting `rule: TimelineRule`
  (e.g. spores near wood → remove wood; beavers + vegetation → dam + raise water).
* Write a test next to `src/timeline/resolve.test.ts`.

## Add a level

Create `src/levels/defs/<NN>-<name>.ts` exporting `level: LevelDef` with a
unique `id` and an `order`. Use `ground()` and `block()` from `levels/helpers.ts`.
Each era is 336px tall on screen; levels can be wider than 1280 (the camera follows).
Use `era: 'past' | 'future'` on an entity for baseline differences nobody caused.
The sandbox has `order: 99` so real levels go before it.

## Add a history book (future → past)

Add `records` to a level. The future player rewrites it with Enter.

```ts
records: [{
  id: 'raven-cliff',
  title: 'Town Chronicle, 1926',
  x: 210, y: 270,                       // where the lectern stands in the future
  variants: [
    { text: 'Nobody ever found a way up Raven Cliff.' },                 // original
    { text: 'Villagers carved steps into Raven Cliff.', add: [/* level entities */] },
    // also possible: remove: ['entity-id'], env: { temperature: 2 }
  ],
}],
```

Also fill in `designNotes` and `exampleSolution`, then run `npm run level:report`
so the report (and any outside reviewer) sees the intended solution.

## Add art

Drop files in `public/assets/`, load them in `BootScene.preload()`, and set
`visual.texture` on the entity kind. Players use texture keys `player-past`
and `player-future`, so loading images with those keys replaces the placeholders.
