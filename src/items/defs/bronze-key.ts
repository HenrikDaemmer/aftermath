import type { EntityKindDef, ItemDef } from '../../shared/types';

/**
 * CORVANI'S KEY: the past player hides it inside a sculpture. What happens to
 * it is decided by what happens to that sculpture (see the level's history
 * fates and effects), so the key itself simply vanishes from the future.
 */
export const item: ItemDef = {
  id: 'bronze-key',
  name: "Corvani's Key",
  description: 'The key to Corvani’s workshop. Small enough to hide inside a sculpture.',
  icon: { color: 0xe8c45a, glyph: '🗝️' },
  usedText: 'You hid the key inside the sculpture.',
  canPlace(ctx) {
    if (!ctx.tagsAt(ctx.x, ctx.y - 20).includes('sculpture')) return 'Stand at a sculpture to hide it';
    return null;
  },
  create(iv) {
    return [{ id: `${iv.id}:key`, kind: 'hidden-key', x: iv.x - 7, y: iv.y - 28, w: 14, h: 14 }];
  },
};

export const kinds: EntityKindDef[] = [
  {
    kind: 'hidden-key',
    label: 'hidden key',
    collision: 'none',
    visual: { shape: 'key', color: 0xe8c45a, accent: 0xfff1b0, alpha: 0.55, depth: 4 },
    // Its fate follows the sculpture it is in; the level's history decides where it ends up.
    age: () => [],
  },
];
