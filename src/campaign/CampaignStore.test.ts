import { describe, expect, it } from 'vitest';
import { CampaignStore, type StorageLike } from './CampaignStore';

const memory = (): StorageLike => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
};

describe('CampaignStore', () => {
  it('consumes, resets, commits and restarts', () => {
    const s = new CampaignStore(['a', 'b', 'c'], memory());
    s.use('a', 0, 0, 1);
    expect(s.available()).toEqual(['b', 'c']);

    s.resetLevel();
    expect(s.available()).toEqual(['a', 'b', 'c']);

    s.use('b', 0, 0, 1);
    s.completeLevel(3);
    expect(s.levelIndex).toBe(1);
    expect(s.available()).toEqual(['a', 'c']);

    s.use('a', 0, 0, 1);
    s.resetLevel(); // only recovers items from THIS level
    expect(s.available()).toEqual(['a', 'c']);

    s.restart();
    expect(s.levelIndex).toBe(0);
    expect(s.available()).toEqual(['a', 'b', 'c']);
  });

  it('cycles history revisions and forgets them on reset and level completion', () => {
    const s = new CampaignStore(['a'], memory());
    expect(s.rewrite('r', 2)).toBe(1);
    expect(s.rewrite('r', 2)).toBe(0);
    s.rewrite('r', 2);
    expect(s.revisions).toEqual({ r: 1 });
    s.resetLevel();
    expect(s.revisions).toEqual({});
    s.rewrite('r', 3);
    s.completeLevel(3);
    expect(s.revisions).toEqual({});
  });

  it('persists across instances', () => {
    const storage = memory();
    const s1 = new CampaignStore(['a', 'b'], storage);
    s1.use('a', 1, 2, -1);
    const s2 = new CampaignStore(['a', 'b'], storage);
    expect(s2.available()).toEqual(['b']);
    expect(s2.state.interventions[0]).toMatchObject({ itemId: 'a', x: 1, y: 2, facing: -1 });
  });

  it('refuses items you do not have', () => {
    const s = new CampaignStore(['a'], memory());
    s.use('a', 0, 0, 1);
    expect(() => s.use('a', 0, 0, 1)).toThrow();
  });

  it('marks the campaign complete after the last level', () => {
    const s = new CampaignStore(['a'], memory());
    s.completeLevel(1);
    expect(s.state.completed).toBe(true);
  });
});
