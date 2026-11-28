import { describe, expect, it } from 'vitest';
import { Session } from './Session';
import { CampaignStore } from '../campaign/CampaignStore';
import { STARTING_INVENTORY } from '../campaign/config';
import { level as crossing } from '../levels/defs/01-the-crossing';
import { level as lostMasterpiece } from '../levels/defs/02-the-lost-masterpiece';
import { getItem } from '../items/registry';
import { makePlacementContext } from '../timeline/placement';
import { resolveWorlds } from '../timeline/resolve';

const TOP = 270;
const fresh = () => {
  const s = new Session([crossing], new CampaignStore(STARTING_INVENTORY, null));
  s.loadCurrentLevel();
  return s;
};

describe('Session inventory', () => {
  it('keeps slots in a stable order and moves the selection to the next unused slot after a use', () => {
    const s = fresh();
    expect(s.inventorySlots().map((x) => x.itemId)).toEqual(['seed', 'wooden-planks', 'stone-blocks']);
    expect(s.selectedItem()).toBe('seed');

    expect(s.useSelected(440, TOP, 1, true)).toBe(true);
    // The seed stays in slot 0 (used); the planks are selected, nothing shifted.
    expect(s.inventorySlots()).toEqual([
      { itemId: 'seed', used: true },
      { itemId: 'wooden-planks', used: false },
      { itemId: 'stone-blocks', used: false },
    ]);
    expect(s.selectedSlot).toBe(1);
    expect(s.selectedItem()).toBe('wooden-planks');
  });

  it('cycling and number keys skip used slots', () => {
    const s = fresh();
    s.useSelected(440, TOP, 1, true); // seed
    s.cycleSelection(1);
    expect(s.selectedItem()).toBe('stone-blocks');
    s.cycleSelection(1); // wraps past the used seed
    expect(s.selectedItem()).toBe('wooden-planks');
    s.selectSlot(0); // used: refused
    expect(s.selectedItem()).toBe('wooden-planks');
    s.selectSlot(2);
    expect(s.selectedItem()).toBe('stone-blocks');
  });

  it('previews what an item becomes in the future, using the real timeline', () => {
    const s = fresh();
    const p = s.preview(440, TOP, 1, true)!;
    expect(p.reason).toBeNull();
    expect(p.future.map((e) => e.kind).sort()).toEqual(['oak-canopy', 'oak-trunk']);
    // Not allowed (in the air) => no future preview.
    expect(s.preview(440, TOP, 1, false)!.future).toEqual([]);
  });
});

describe('Level 1: The Crossing has no shortcuts', () => {
  const past = resolveWorlds(crossing, []).past;
  const ctx = (x: number, facing: 1 | -1 = 1) => makePlacementContext(past, x, TOP, facing, true);

  it('stone blocks cannot be placed on the soft river banks', () => {
    expect(getItem('stone-blocks').canPlace(ctx(470))).toMatch(/rock/);
    expect(getItem('stone-blocks').canPlace(ctx(730, -1))).toMatch(/rock/);
    // ...but wooden planks can.
    expect(getItem('wooden-planks').canPlace(ctx(470))).toBeNull();
  });

  it('no bridge can be built off the edge of the level', () => {
    const top = makePlacementContext(past, 1270, 150, 1, true);
    expect(getItem('stone-blocks').canPlace(top)).not.toBeNull();
  });

  it('the chronicle stands on the far bank, so the future player must cross first', () => {
    const record = crossing.records![0];
    const river = crossing.entities.find((e) => e.id === 'river')!;
    expect(record.x).toBeGreaterThan(river.x + river.w);
  });

  it('the example solution gives the future an oak whose canopy reaches out over the river', () => {
    const { future } = resolveWorlds(crossing, crossing.exampleSolution!.items.map((it, i) => ({ id: `s${i}`, order: i, ...it })), crossing.exampleSolution!.revisions);
    const canopy = future.entities.find((e) => e.kind === 'oak-canopy')!;
    const river = crossing.entities.find((e) => e.id === 'river')!;
    expect(canopy.x + canopy.w).toBeGreaterThan(river.x + river.w / 2);
    expect(future.entities.some((e) => e.kind === 'wood-bridge')).toBe(false); // planks rotted
    expect(future.entities.filter((e) => e.kind === 'carved-steps')).toHaveLength(3);
  });
});

describe('Session: history book, pickups and locked exits (level 2)', () => {
  const lost = () => {
    const s = new Session([crossing, lostMasterpiece], new CampaignStore(STARTING_INVENTORY, null));
    s.store.completeLevel(2);
    s.loadCurrentLevel();
    return s;
  };

  it('grants the key once, and hides future consequences of past actions', () => {
    const s = lost();
    expect(s.inventorySlots().map((x) => x.itemId)).toContain('bronze-key');
    s.loadCurrentLevel();
    expect(s.inventorySlots().filter((x) => x.itemId === 'bronze-key')).toHaveLength(1);
    s.selectSlot(s.inventorySlots().findIndex((x) => x.itemId === 'bronze-key'));
    const p = s.preview(560, 236, 1, true)!;
    expect(p.reason).toBeNull();
    expect(p.future).toEqual([]); // no "IN 2026" spoiler on puzzle levels
  });

  it('reads a passage as text with an inline editable phrase, and rewrites it', () => {
    const s = lost();
    s.setFocusedRecord('p-war');
    expect(s.openBook()).toBe(true);
    const page = s.bookPage('p-war')!;
    expect(page.segments).toEqual([
      { text: 'As the front neared Montevale in 1944, the city’s treasures were ' },
      { varId: 'war', options: ['left where they stood', 'carried down into the cathedral crypt'], selected: 0 },
      { text: '.' },
    ]);
    expect(s.rewrite('war', 1)).toBe(true);
    expect(s.worlds.history.choices.war).toBe('crypt');
    expect(s.rewrite('war', 1)).toBe(false); // already so
  });

  it('the sealed door needs the key; the key is picked up from the sculpture', () => {
    const s = lost();
    s.setAtExit('future', true);
    expect(s.atExit.future).toBe(false);
    const key = s.inventorySlots().findIndex((x) => x.itemId === 'bronze-key');
    s.selectSlot(key);
    s.useSelected(560, 236, 1, true);
    s.rewrite('war', 1);
    s.rewrite('owner', 1);
    const pickup = s.worlds.future.entities.find((e) => e.kind === 'corvani-key')!;
    s.pickUp(pickup);
    s.setAtExit('future', true);
    expect(s.atExit.future).toBe(true);
  });
});
