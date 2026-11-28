import type { LevelDef } from '../../shared/types';
import { block, ground } from '../helpers';

/**
 * PLACEHOLDER. A playground to try items and test inventory carry-over.
 * Replace with real levels 2 and 3 (use order 2 and 3; this one stays last).
 */
const H = 336;
const TOP = 270;

export const level: LevelDef = {
  id: 'sandbox',
  order: 99,
  name: 'Sandbox (placeholder)',
  hint: 'Work in progress: try your remaining items here.',
  width: 1600,
  height: H,
  spawns: { past: { x: 70, y: TOP }, future: { x: 70, y: TOP } },
  exits: {
    past: { x: 1520, y: TOP - 72, w: 48, h: 72 },
    future: { x: 1520, y: TOP - 72, w: 48, h: 72 },
  },
  entities: [
    ground('soil', 0, 600, TOP, H, { id: 'g1' }),
    block('water', 600, TOP + 22, 100, H - TOP - 22, { id: 'pond' }),
    ground('rock', 700, 300, TOP, H, { id: 'g2' }),
    block('rock-ledge', 800, TOP - 90, 120, 16, { id: 'ledge' }),
    ground('ice', 1000, 200, TOP, H, { id: 'ice' }),
    ground('soil', 1200, 400, TOP, H, { id: 'g3' }),
  ],
};
