import type { EntityKindDef } from '../../shared/types';

/** Purely visual set dressing. Shows players that time has passed. */
export const kinds: EntityKindDef[] = [
  {
    kind: 'flowers',
    label: 'flowers',
    collision: 'none',
    visual: { shape: 'sprout', color: 0x4f8f2f, accent: 0xf2c94c, depth: 2 },
    // Flowers don't survive a century, but new ones grow: keep them.
  },
  {
    kind: 'signpost',
    label: 'old signpost',
    collision: 'none',
    tags: ['wood'],
    visual: { shape: 'decor', color: 0x8a5a33, accent: 0xe9d3a6, depth: 2 },
    age: (e) => [{ ...e, id: `${e.id}~rotten`, kind: 'rubble-small' }],
  },
  {
    kind: 'rubble-small',
    label: 'rotten wood',
    collision: 'none',
    visual: { shape: 'rubble', color: 0x4a3524, depth: 2 },
  },
];
