import type { EntityKindDef, ItemDef } from '../../shared/types';

/**
 * TREE SEED: plant it in the past, it is a sapling. 100 years later it is an
 * ancient oak with a climbable trunk and a wide canopy you can walk on.
 */
const TREE_HEIGHT = 200;
const CANOPY_WIDTH = 420;

export const item: ItemDef = {
  id: 'seed',
  name: 'Oak Seed',
  description: 'Tiny now. Huge in a century.',
  icon: { color: 0x7fbf3f, glyph: '🌱' },
  story: 'The seed was planted. A century later, an ancient oak stands there.',
  canPlace(ctx) {
    if (!ctx.onGround) return 'Land first';
    if (!ctx.tagsAt(ctx.x, ctx.y + 2).includes('soil')) return 'Seeds need soil';
    return null;
  },
  create(iv) {
    return [{ id: `${iv.id}:sapling`, kind: 'sapling', x: iv.x - 8, y: iv.y - 20, w: 16, h: 20 }];
  },
};

export const kinds: EntityKindDef[] = [
  {
    kind: 'sapling',
    label: 'sapling',
    collision: 'none',
    tags: ['plant', 'vegetation'],
    visual: { shape: 'sprout', color: 0x4f8f2f, accent: 0x9ad65a, depth: 3 },
    age(e) {
      const cx = e.x + e.w / 2;
      const ground = e.y + e.h;
      const height = Number(e.props?.height ?? TREE_HEIGHT);
      const top = ground - height;
      return [
        { id: `${e.id}>trunk`, kind: 'oak-trunk', x: cx - 18, y: top, w: 36, h: height, sourceInterventionId: e.sourceInterventionId },
        {
          id: `${e.id}>canopy`,
          kind: 'oak-canopy',
          x: cx - CANOPY_WIDTH / 2,
          y: top,
          w: CANOPY_WIDTH,
          h: 16,
          sourceInterventionId: e.sourceInterventionId,
        },
      ];
    },
  },
  {
    kind: 'oak-trunk',
    label: 'ancient oak',
    collision: 'climbable',
    tags: ['wood', 'tree', 'vegetation'],
    visual: { shape: 'trunk', color: 0x5a3b22, accent: 0x3f2815, depth: 3 },
  },
  {
    kind: 'oak-canopy',
    label: 'oak canopy',
    collision: 'platform',
    tags: ['wood', 'tree', 'vegetation'],
    visual: { shape: 'canopy', color: 0x2f6b2a, accent: 0x4c9a3c, depth: 4 },
  },
];
