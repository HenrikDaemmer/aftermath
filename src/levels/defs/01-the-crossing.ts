import type { LevelDef } from '../../shared/types';
import { block, ground } from '../helpers';

/**
 * LEVEL 1 – TUTORIAL. Teaches both directions of time.
 *
 *   PAST -> FUTURE: a river too wide to jump in both eras. Wooden planks get
 *   the past player across but rot. An oak seed planted near the bank grows
 *   into a tree the future player climbs and crosses via its canopy.
 *
 *   FUTURE -> PAST: both exits sit on Raven Cliff, too high to jump. The town
 *   chronicle in the future says nobody ever found a way up. The future
 *   player rewrites it, and stone steps appear in the past (and, being
 *   stone, are still there 100 years later).
 */
const H = 336;
const TOP = 270;
const CLIFF_X = 920;
const CLIFF_TOP = 150;

export const level: LevelDef = {
  id: 'the-crossing',
  order: 1,
  name: '1 · The Crossing',
  hint: 'Past: cross the river. Future: someone should read the town chronicle…',
  width: 1280,
  height: H,
  spawns: { past: { x: 70, y: TOP }, future: { x: 70, y: TOP } },
  exits: {
    past: { x: 1190, y: CLIFF_TOP - 72, w: 48, h: 72 },
    future: { x: 1190, y: CLIFF_TOP - 72, w: 48, h: 72 },
  },
  entities: [
    ground('soil', 0, 480, TOP, H, { id: 'bank-left' }),
    ground('soil', 720, CLIFF_X - 720, TOP, H, { id: 'bank-right' }),
    ground('rock', CLIFF_X, 1280 - CLIFF_X, CLIFF_TOP, H, { id: 'raven-cliff' }),
    block('water', 480, TOP + 22, 240, H - TOP - 22, { id: 'river' }),
    block('signpost', 400, TOP - 40, 24, 40, { id: 'sign' }),
    block('flowers', 180, TOP - 14, 30, 14, { id: 'flowers-a', era: 'past' }),
    block('flowers', 760, TOP - 14, 30, 14, { id: 'flowers-b' }),
    block('flowers', 1000, CLIFF_TOP - 14, 30, 14, { id: 'flowers-c', era: 'future' }),
  ],
  records: [
    {
      id: 'raven-cliff',
      title: 'Town Chronicle, 1926',
      x: 210,
      y: TOP,
      variants: [
        { text: 'Nobody ever found a way up Raven Cliff.' },
        {
          text: 'Villagers carved stone steps into Raven Cliff.',
          add: [
            ground('carved-steps', 800, 120, 240, H, { id: 'steps-1' }),
            ground('carved-steps', 840, 80, 210, H, { id: 'steps-2' }),
            ground('carved-steps', 880, 40, 180, H, { id: 'steps-3' }),
          ],
        },
      ],
    },
  ],
  exampleSolution: {
    items: [
      { itemId: 'seed', x: 440, y: TOP, facing: 1 },
      { itemId: 'wooden-planks', x: 470, y: TOP, facing: 1 },
    ],
    revisions: { 'raven-cliff': 1 },
  },
  designNotes: [
    'Intended solution: past plants the Oak Seed near the left bank (roughly x 380-470; the canopy must reach far enough over the river) and builds Wooden Planks at the river edge.',
    'Future rewrites the chronicle (steps appear in both eras), climbs the oak, walks the canopy, drops onto the right bank, climbs the steps.',
    'Stone Blocks also bridge both eras at once, but spending them here leaves less for later levels.',
    'Without the chronicle rewrite neither player can reach the cliff-top exits (cliff is 120px, max jump is ~96px).',
  ].join('\n'),
};
