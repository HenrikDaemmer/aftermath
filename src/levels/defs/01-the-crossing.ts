import type { LevelDef } from '../../shared/types';
import { block, ground } from '../helpers';

/**
 * LEVEL 1 – THE CROSSING. Teaches both directions of time, and that the two
 * players need each other in a fixed order:
 *
 *   1. PAST -> FUTURE: a river too wide to jump. Stone Blocks are the obvious
 *      answer but the banks are soft soil and stone needs rock ("Too heavy").
 *      Wooden Planks carry the past player, but the future preview shows they
 *      will have rotted by 2026. The future player can only cross if the
 *      past plants the Oak Seed close enough to the river: the oak's canopy
 *      becomes their bridge.
 *   2. FUTURE -> PAST: the town chronicle stands on the FAR bank, so the
 *      future player must cross first. Rewriting it ("villagers carved
 *      steps into Raven Cliff") makes steps appear in both eras.
 *   3. Both climb the steps to the exits on Raven Cliff.
 */
const H = 336;
const TOP = 270;
const RIVER_X = 480;
const RIVER_W = 240;
const CLIFF_X = 1000;
const CLIFF_TOP = 150;

export const level: LevelDef = {
  id: 'the-crossing',
  order: 1,
  name: '1 · The Crossing',
  hint: 'Get BOTH of you to the top of Raven Cliff. What 1926 builds, 2026 inherits… if it lasts.',
  // Tutorial: show what past actions do to the future (ripple, preview, story). Later levels hide it.
  revealConsequences: true,
  tutorial: {
    past: '1926 · Pick an item with 1-3, stand where it should go, press E. What you build may last until 2026.',
    future: '2026 · Stand at a glowing chronicle and press ENTER to rewrite history.',
  },
  width: 1280,
  height: H,
  spawns: { past: { x: 70, y: TOP }, future: { x: 70, y: TOP } },
  exits: {
    past: { x: 1190, y: CLIFF_TOP - 72, w: 48, h: 72 },
    future: { x: 1190, y: CLIFF_TOP - 72, w: 48, h: 72 },
  },
  entities: [
    ground('soil', 0, RIVER_X, TOP, H, { id: 'bank-left' }),
    ground('soil', RIVER_X + RIVER_W, CLIFF_X - RIVER_X - RIVER_W, TOP, H, { id: 'bank-right' }),
    ground('rock', CLIFF_X, 1280 - CLIFF_X, CLIFF_TOP, H, { id: 'raven-cliff' }),
    block('water', RIVER_X, TOP + 22, RIVER_W, H - TOP - 22, { id: 'river' }),
    block('signpost', 330, TOP - 40, 24, 40, { id: 'sign' }),
    block('flowers', 180, TOP - 14, 30, 14, { id: 'flowers-a', era: 'past' }),
    block('flowers', 740, TOP - 14, 30, 14, { id: 'flowers-b' }),
    block('flowers', 1060, CLIFF_TOP - 14, 30, 14, { id: 'flowers-c', era: 'future' }),
  ],
  records: [
    {
      id: 'raven-cliff',
      title: 'Town Chronicle, 1926',
      // On the far bank: the future player has to get across before they can rewrite it.
      x: 820,
      y: TOP,
      variants: [
        { text: 'Nobody ever found a way up Raven Cliff.' },
        {
          text: 'Villagers carved stone steps into Raven Cliff.',
          add: [
            ground('carved-steps', CLIFF_X - 120, 120, TOP - 30, H, { id: 'steps-1' }),
            ground('carved-steps', CLIFF_X - 80, 80, TOP - 60, H, { id: 'steps-2' }),
            ground('carved-steps', CLIFF_X - 40, 40, TOP - 90, H, { id: 'steps-3' }),
          ],
        },
      ],
    },
  ],
  history: {
    facts: [
      { id: 'bridge', item: 'wooden-planks' },
      { id: 'oak', item: 'seed' },
    ],
    chronicle: [
      { year: 1926, when: { fact: { bridge: true } }, text: 'A traveller lays a plank bridge across the river.' },
      { year: 1926, when: { fact: { oak: true } }, text: 'An oak seed is planted on the riverbank.' },
      { year: 1926, when: { choice: { 'raven-cliff': 1 } }, text: 'Villagers carve stone steps into Raven Cliff.' },
      { year: 1958, when: { fact: { bridge: true } }, text: 'The plank bridge rots and is swept away.' },
      { year: 2026, when: { fact: { oak: true } }, text: 'The old oak’s crown reaches across the river. Walkers cross through its branches.' },
      { year: 2026, when: { choice: { 'raven-cliff': 1 } }, text: 'The steps are worn smooth, but they still lead to the top of Raven Cliff.' },
    ],
  },
  exampleSolution: {
    items: [
      { itemId: 'seed', x: 440, y: TOP, facing: 1 },
      { itemId: 'wooden-planks', x: 470, y: TOP, facing: 1 },
    ],
    revisions: { 'raven-cliff': 1 },
  },
  designNotes: [
    'Intended solution: past plants the Oak Seed on the left bank close to the river (about x 300-475; the closer, the easier the drop), then builds Wooden Planks at the river edge and crosses.',
    'Future climbs the oak, walks the canopy, drops onto the far bank, rewrites the chronicle there (steps appear in both eras), and both climb the steps.',
    'Red herrings: Stone Blocks cannot be placed (the banks are soil, stone needs rock). Planks alone strand the future player (they rot). A seed planted far from the river leaves the canopy short of the far bank.',
    'Order matters: the chronicle is on the far bank, so the future player cannot rewrite it before the oak exists.',
    'Without the chronicle rewrite neither player can reach the cliff-top exits (cliff is 120px, max jump is ~96px).',
  ].join('\n'),
};
