import type { EntityKindDef, ItemDef } from '../../shared/types';
import { bridgeCreate, bridgeCanPlace } from './_bridge';

/** WOODEN PLANKS: a bridge now. Rotten mush in 100 years. */
export const item: ItemDef = {
  id: 'wooden-planks',
  name: 'Wooden Planks',
  description: 'A quick bridge. Wood does not last.',
  icon: { color: 0xc08a4f, glyph: '🪵' },
  story: 'You built a wooden bridge. A century later it has rotted away.',
  canPlace: bridgeCanPlace,
  create: (iv) => bridgeCreate(iv, 'wood-bridge'),
};

export const kinds: EntityKindDef[] = [
  {
    kind: 'wood-bridge',
    label: 'wooden bridge',
    collision: 'solid',
    tags: ['wood', 'bridge'],
    visual: { shape: 'plank', color: 0xb07a45, accent: 0x7a4f27, depth: 4 },
    // 100 years later: only stumps at both ends remain.
    age: (e) => [
      { id: `${e.id}>stumpA`, kind: 'rotten-bridge', x: e.x, y: e.y, w: 34, h: e.h, sourceInterventionId: e.sourceInterventionId },
      { id: `${e.id}>stumpB`, kind: 'rotten-bridge', x: e.x + e.w - 34, y: e.y, w: 34, h: e.h, sourceInterventionId: e.sourceInterventionId },
    ],
  },
  {
    kind: 'rotten-bridge',
    label: 'rotten bridge',
    collision: 'none',
    tags: ['wood', 'rotten'],
    visual: { shape: 'rubble', color: 0x4a3524, depth: 4 },
  },
];
