import type { EntityState, WorldDiff, WorldState } from '../shared/types';

/** Which entities appeared or disappeared between two versions of the same era. */
export function diffWorlds(prev: WorldState | null, next: WorldState): WorldDiff {
  const before = new Map((prev?.entities ?? []).map((e) => [e.id, e]));
  const after = new Map(next.entities.map((e) => [e.id, e]));
  const added: EntityState[] = [];
  const removed: EntityState[] = [];
  for (const [id, e] of after) {
    const old = before.get(id);
    if (!old || !sameEntity(old, e)) added.push(e);
  }
  for (const [id, e] of before) {
    const now = after.get(id);
    if (!now || !sameEntity(e, now)) removed.push(e);
  }
  return { added, removed };
}

const sameEntity = (a: EntityState, b: EntityState) =>
  a.kind === b.kind && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
