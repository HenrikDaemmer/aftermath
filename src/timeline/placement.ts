import type { Facing, PlacementContext, WorldState } from '../shared/types';
import { contains } from '../shared/geometry';

export function makePlacementContext(past: WorldState, x: number, y: number, facing: Facing, onGround: boolean): PlacementContext {
  return {
    past,
    x,
    y,
    facing,
    onGround,
    isSolidAt: (px, py) =>
      past.entities.some((e) => (e.collision === 'solid' || e.collision === 'platform') && contains(e, px, py)),
    tagsAt: (px, py) => past.entities.filter((e) => contains(e, px, py)).flatMap((e) => e.tags ?? []),
  };
}
