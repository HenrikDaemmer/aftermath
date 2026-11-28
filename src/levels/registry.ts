import type { LevelDef } from '../shared/types';

/**
 * Auto-registration: every file in ./defs exporting `level` becomes part of
 * the campaign, sorted by `level.order`. Adding a level = adding ONE file.
 */
const modules = import.meta.glob<{ level?: LevelDef }>('./defs/*.ts', { eager: true });

export const levels: LevelDef[] = Object.values(modules)
  .flatMap((m) => (m.level ? [m.level] : []))
  .sort((a, b) => a.order - b.order);

export function getLevel(index: number): LevelDef | undefined {
  return levels[index];
}
