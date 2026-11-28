import type { LevelDef } from '../../shared/types';
import { block, ground } from '../helpers';

/**
 * LEVEL 1 – TUTORIAL. A river too wide to jump, in both eras.
 *  - Wooden planks get the PAST player across, but rot before the future.
 *  - An oak seed planted near the bank becomes a tree whose canopy the
 *    FUTURE player can climb and cross.
 *  - Stone blocks solve both at once, but they are the more valuable item.
 */
const H = 336;
const TOP = 270;

export const level: LevelDef = {
  id: 'the-crossing',
  order: 1,
  name: '1 · The Crossing',
  hint: 'Both of you need to cross the river. What lasts 100 years?',
  width: 1280,
  height: H,
  spawns: { past: { x: 70, y: TOP }, future: { x: 70, y: TOP } },
  exits: {
    past: { x: 1190, y: TOP - 72, w: 48, h: 72 },
    future: { x: 1190, y: TOP - 72, w: 48, h: 72 },
  },
  entities: [
    ground('soil', 0, 480, TOP, H, { id: 'bank-left' }),
    ground('soil', 720, 560, TOP, H, { id: 'bank-right' }),
    block('water', 480, TOP + 22, 240, H - TOP - 22, { id: 'river' }),
    block('signpost', 400, TOP - 40, 24, 40, { id: 'sign' }),
    block('flowers', 180, TOP - 14, 30, 14, { id: 'flowers-a', era: 'past' }),
    block('flowers', 860, TOP - 14, 30, 14, { id: 'flowers-b' }),
    block('flowers', 260, TOP - 14, 30, 14, { id: 'flowers-c', era: 'future' }),
  ],
};
