import type { EntityInstance, Intervention, PlacementContext } from '../../shared/types';

/** Shared helpers for bridge-like items. Files starting with _ export no item. */
export const BRIDGE_LENGTH = 300;
export const BRIDGE_THICKNESS = 14;

export function bridgeCanPlace(ctx: PlacementContext): string | null {
  if (!ctx.onGround) return 'Land first';
  // There must be a gap just ahead of the player.
  const probeX = ctx.x + ctx.facing * 40;
  if (probeX < 0 || probeX > ctx.past.width) return 'Nothing to bridge here';
  if (ctx.isSolidAt(probeX, ctx.y + 6)) return 'Stand at the edge of a gap';
  return null;
}

export function bridgeCreate(iv: Intervention, kind: string): EntityInstance[] {
  const x = iv.facing > 0 ? iv.x - 12 : iv.x + 12 - BRIDGE_LENGTH;
  return [{ id: `${iv.id}:bridge`, kind, x, y: iv.y, w: BRIDGE_LENGTH, h: BRIDGE_THICKNESS }];
}
