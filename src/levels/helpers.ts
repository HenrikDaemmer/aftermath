import type { LevelEntity } from '../shared/types';

/** Small helpers so level files read like a map, not like JSON soup. */
let counter = 0;
const nextId = (kind: string) => `${kind}-${++counter}`;

export const block = (kind: string, x: number, y: number, w: number, h: number, extra: Partial<LevelEntity> = {}): LevelEntity => ({
  id: extra.id ?? nextId(kind),
  kind,
  x,
  y,
  w,
  h,
  ...extra,
});

/** Ground from x to x+w whose top surface is at `top`, extending to the level bottom. */
export const ground = (kind: string, x: number, w: number, top: number, levelHeight: number, extra: Partial<LevelEntity> = {}) =>
  block(kind, x, top, w, levelHeight - top, extra);
