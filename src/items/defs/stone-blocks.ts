import type { EntityKindDef, ItemDef } from '../../shared/types';
import { bridgeCreate, bridgeCanPlace } from './_bridge';

/**
 * STONE BLOCKS: a bridge that lasts. Solves both eras at once, but it is heavy:
 * it must rest on rock or stone. Soft banks (soil, wood) cannot carry it.
 */
export const item: ItemDef = {
  id: 'stone-blocks',
  name: 'Stone Blocks',
  description: 'Heavy and permanent. Needs rock to rest on.',
  icon: { color: 0x9a9ca5, glyph: '🪨' },
  story: 'You built a stone bridge. A century later it is mossy, but still standing.',
  canPlace(ctx) {
    const reason = bridgeCanPlace(ctx);
    if (reason) return reason;
    const footing = ctx.tagsAt(ctx.x, ctx.y + 2);
    if (!footing.includes('rock') && !footing.includes('stone')) return 'Too heavy: needs rock to rest on';
    return null;
  },
  create: (iv) => bridgeCreate(iv, 'stone-bridge'),
};

export const kinds: EntityKindDef[] = [
  {
    kind: 'stone-bridge',
    label: 'stone bridge',
    collision: 'solid',
    tags: ['stone', 'bridge'],
    visual: { shape: 'stone', color: 0x8a8d96, accent: 0xa9acb5, depth: 4 },
    age: (e) => [{ ...e, id: `${e.id}>mossy`, kind: 'mossy-stone-bridge' }],
  },
  {
    kind: 'mossy-stone-bridge',
    label: 'mossy stone bridge',
    collision: 'solid',
    tags: ['stone', 'bridge'],
    visual: { shape: 'stone', color: 0x737a72, accent: 0x5f8f4a, depth: 4 },
  },
];
