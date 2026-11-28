import { describe, expect, it } from 'vitest';
import { resolveWorlds } from './resolve';
import { diffWorlds } from './diff';
import { level as crossing } from '../levels/defs/01-the-crossing';
import type { Intervention, LevelDef } from '../shared/types';

const iv = (itemId: string, x: number, order = 0): Intervention => ({ id: `t${order}`, itemId, x, y: 270, facing: 1, order });
const kinds = (es: { kind: string }[]) => es.map((e) => e.kind);

describe('resolveWorlds', () => {
  it('with no interventions, both eras exist and the future has aged baseline entities', () => {
    const { past, future } = resolveWorlds(crossing, []);
    expect(kinds(past.entities)).toContain('signpost');
    expect(kinds(future.entities)).not.toContain('signpost');
    expect(kinds(future.entities)).toContain('rubble-small');
    // era: 'past' / 'future' authored entities
    expect(past.entities.some((e) => e.id === 'flowers-a')).toBe(true);
    expect(future.entities.some((e) => e.id === 'flowers-a')).toBe(false);
    expect(future.entities.some((e) => e.id === 'flowers-c')).toBe(true);
  });

  it('a seed is a sapling in the past and a climbable oak in the future', () => {
    const { past, future } = resolveWorlds(crossing, [iv('seed', 440)]);
    expect(past.entities.find((e) => e.kind === 'sapling')?.collision).toBe('none');
    expect(future.entities.find((e) => e.kind === 'oak-trunk')?.collision).toBe('climbable');
    expect(future.entities.find((e) => e.kind === 'oak-canopy')?.collision).toBe('platform');
  });

  it('wooden planks are solid now and rotten later; stone lasts', () => {
    const wood = resolveWorlds(crossing, [iv('wooden-planks', 470)]);
    expect(wood.past.entities.find((e) => e.kind === 'wood-bridge')?.collision).toBe('solid');
    expect(wood.future.entities.filter((e) => e.tags?.includes('bridge'))).toHaveLength(0);

    const stone = resolveWorlds(crossing, [iv('stone-blocks', 470)]);
    expect(stone.future.entities.find((e) => e.tags?.includes('bridge'))?.collision).toBe('solid');
  });

  it('is deterministic', () => {
    const ivs = [iv('seed', 300, 0), iv('wooden-planks', 470, 1)];
    expect(resolveWorlds(crossing, ivs)).toEqual(resolveWorlds(crossing, [...ivs].reverse()));
  });

  it('runs rules: warmth melts ice in the future only', () => {
    const icy: LevelDef = { ...crossing, id: 'icy', records: [], env: { temperature: 5 }, entities: [{ id: 'i', kind: 'ice', x: 0, y: 0, w: 10, h: 10 }] };
    const { past, future } = resolveWorlds(icy, []);
    expect(kinds(past.entities)).toEqual(['ice']);
    expect(kinds(future.entities)).toEqual(['water']);
  });

  it('rewriting history changes the past, and therefore the future', () => {
    const original = resolveWorlds(crossing, []);
    const rewritten = resolveWorlds(crossing, [], { 'raven-cliff': 1 });
    expect(original.past.entities.some((e) => e.kind === 'carved-steps')).toBe(false);
    expect(rewritten.past.entities.filter((e) => e.kind === 'carved-steps')).toHaveLength(3);
    // stone lasts a century
    expect(rewritten.future.entities.filter((e) => e.kind === 'carved-steps')).toHaveLength(3);
    // the chronicle itself only exists in the future
    expect(rewritten.future.entities.some((e) => e.kind === 'history-book')).toBe(true);
    expect(rewritten.past.entities.some((e) => e.kind === 'history-book')).toBe(false);
  });

  it('a history variant can remove baseline entities from both eras', () => {
    const lvl: LevelDef = {
      ...crossing,
      records: [{ id: 'r', title: 't', x: 0, y: 0, variants: [{ text: 'a' }, { text: 'b', remove: ['river'] }] }],
    };
    const { past, future } = resolveWorlds(lvl, [], { r: 1 });
    expect(past.entities.some((e) => e.id === 'river')).toBe(false);
    expect(future.entities.some((e) => e.id === 'river')).toBe(false);
  });

  it('diff reports what appeared and vanished', () => {
    const a = resolveWorlds(crossing, []);
    const b = resolveWorlds(crossing, [iv('seed', 440)]);
    const d = diffWorlds(a.future, b.future);
    expect(kinds(d.added).sort()).toEqual(['oak-canopy', 'oak-trunk']);
    expect(d.removed).toHaveLength(0);
  });
});
