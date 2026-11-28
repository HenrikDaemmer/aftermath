import type { EntityKindDef } from '../../shared/types';

/** Static landscape pieces used by level files. They do not change over 100 years. */
export const kinds: EntityKindDef[] = [
  {
    kind: 'soil',
    label: 'soil',
    collision: 'solid',
    tags: ['soil', 'ground'],
    visual: { shape: 'block', color: 0x6b4a2f, accent: 0x5e9e3a },
  },
  {
    kind: 'rock',
    label: 'rock',
    collision: 'solid',
    tags: ['rock', 'ground'],
    visual: { shape: 'stone', color: 0x6d6f78, accent: 0x8a8d96 },
  },
  {
    kind: 'water',
    label: 'river',
    collision: 'hazard',
    tags: ['water'],
    visual: { shape: 'water', color: 0x2f7fb8, accent: 0x9fd4f5, alpha: 0.85, depth: 5 },
  },
  {
    kind: 'ice',
    label: 'ice',
    collision: 'solid',
    tags: ['ice', 'ground'],
    visual: { shape: 'ice', color: 0xbfe6f5, accent: 0xffffff },
  },
  {
    kind: 'rock-ledge',
    label: 'rock ledge',
    collision: 'platform',
    tags: ['rock'],
    visual: { shape: 'stone', color: 0x6d6f78, accent: 0x8a8d96 },
  },
];
