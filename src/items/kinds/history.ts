import type { EntityKindDef } from '../../shared/types';

/** Lecterns with chronicles (future only) and things rewritten history can create. */
export const kinds: EntityKindDef[] = [
  {
    kind: 'history-book',
    label: 'town chronicle',
    collision: 'none',
    tags: ['history'],
    visual: { shape: 'book', color: 0x6b4a2f, accent: 0xf3e6c4, depth: 6 },
  },
  {
    kind: 'carved-steps',
    label: 'carved stone steps',
    collision: 'solid',
    tags: ['stone'],
    visual: { shape: 'stone', color: 0x9a8f80, accent: 0xc4b8a4, depth: 1 },
    // Stone lasts: unchanged after 100 years.
  },
];
