import type { EntityKindDef } from '../../shared/types';

/**
 * City, art and heritage pieces (level 2, The Lost Masterpiece).
 * Text on plaques, posters and graffiti lives in `props.text` on the entity,
 * so levels can write their own clues without new kinds.
 */
export const kinds: EntityKindDef[] = [
  {
    kind: 'cobbles',
    label: 'cobbled street',
    collision: 'solid',
    tags: ['stone', 'ground'],
    visual: { shape: 'block', color: 0x8a7f70, accent: 0xa89c8a },
  },
  {
    kind: 'plinth',
    label: 'plinth',
    collision: 'solid',
    tags: ['stone', 'marble'],
    visual: { shape: 'stone', color: 0xcfc6b4, accent: 0xe6dfd0, depth: 1 },
  },
  {
    kind: 'statue-guardian',
    label: 'the Guardian',
    collision: 'none',
    tags: ['sculpture', 'marble'],
    visual: { shape: 'statue', color: 0xece6d8, accent: 0xb9b2a2, depth: 3 },
  },
  {
    kind: 'statue-lion',
    label: 'the bronze Lion',
    collision: 'none',
    tags: ['sculpture', 'bronze'],
    visual: { shape: 'statue', color: 0xa8743a, accent: 0x6f4a22, depth: 3 },
  },
  {
    kind: 'statue-fragments',
    label: 'fragments',
    collision: 'none',
    tags: ['sculpture', 'marble'],
    visual: { shape: 'statue', color: 0xd9d2c2, accent: 0xa8a090, depth: 3 },
  },
  {
    kind: 'plaque',
    label: 'plaque',
    collision: 'none',
    visual: { shape: 'plaque', color: 0xd9d0bd, accent: 0x3b2f22, depth: 4 },
  },
  {
    kind: 'facade',
    label: 'building',
    collision: 'none',
    visual: { shape: 'facade', color: 0xc9a57a, accent: 0x7a5a3a, depth: -5 },
  },
  {
    kind: 'bars',
    label: 'vault bars',
    collision: 'solid',
    tags: ['metal'],
    visual: { shape: 'bars', color: 0x3a3f46, accent: 0x8a9099, depth: 8 },
  },
  {
    kind: 'masonry',
    label: 'masonry',
    collision: 'solid',
    tags: ['stone'],
    visual: { shape: 'stone', color: 0x77706a, accent: 0x99928a, depth: 2 },
  },
  {
    kind: 'stone-ledge',
    label: 'stone ledge',
    collision: 'platform',
    tags: ['stone'],
    visual: { shape: 'stone', color: 0x9b9183, accent: 0xbdb3a4, depth: 2 },
  },
  {
    kind: 'corvani-key',
    label: "Corvani's key",
    collision: 'none',
    tags: ['pickup'],
    visual: { shape: 'key', color: 0xe8c45a, accent: 0xfff1b0, depth: 9 },
  },
];
