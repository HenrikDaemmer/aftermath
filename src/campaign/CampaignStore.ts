import type { CampaignState, Facing, Intervention, ItemId, Revisions } from '../shared/types';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * THE ONE AUTHORITATIVE CAMPAIGN STATE.
 *
 * - `inventory` is what you had when the current level started (committed).
 * - `interventions` are what you have used in the current level (uncommitted).
 * - available items = inventory minus one copy per intervention.
 * - `revisions` are the history records the future player rewrote in this level.
 * - resetLevel()    drops interventions and revisions: items come back.
 * - completeLevel() commits: used items are gone for good.
 * - restart()       back to the starting inventory and level 0.
 *
 * Persisted to localStorage so a refresh during the demo loses nothing.
 */
export class CampaignStore {
  private s: CampaignState;

  constructor(
    private readonly startingInventory: readonly ItemId[],
    private readonly storage: StorageLike | null = safeLocalStorage(),
    private readonly key = 'aftermath.campaign.v1',
  ) {
    this.s = this.load() ?? this.fresh();
  }

  get state(): Readonly<CampaignState> {
    return this.s;
  }

  get levelIndex(): number {
    return this.s.levelIndex;
  }

  /** Items usable right now, in inventory order. */
  available(): ItemId[] {
    const left = [...this.s.inventory];
    for (const iv of this.s.interventions) {
      const i = left.indexOf(iv.itemId);
      if (i >= 0) left.splice(i, 1);
    }
    return left;
  }

  /** Items consumed in the current level (recoverable with resetLevel). */
  usedThisLevel(): ItemId[] {
    return this.s.interventions.map((iv) => iv.itemId);
  }

  get revisions(): Revisions {
    return this.s.revisions ?? {};
  }

  /** Future player rewrites a history record: move to its next variant (wrapping). */
  rewrite(recordId: string, variantCount: number): number {
    const next = ((this.revisions[recordId] ?? 0) + 1) % Math.max(1, variantCount);
    this.s = { ...this.s, revisions: { ...this.revisions, [recordId]: next } };
    this.save();
    return next;
  }

  use(itemId: ItemId, x: number, y: number, facing: Facing): Intervention {
    if (!this.available().includes(itemId)) throw new Error(`Item "${itemId}" is not available`);
    const iv: Intervention = {
      id: `iv${this.s.nextInterventionId}`,
      itemId,
      x: Math.round(x),
      y: Math.round(y),
      facing,
      order: this.s.interventions.length,
    };
    this.s = { ...this.s, interventions: [...this.s.interventions, iv], nextInterventionId: this.s.nextInterventionId + 1 };
    this.save();
    return iv;
  }

  /** Add a level's granted items once per campaign (idempotent). */
  grant(levelId: string, items: readonly ItemId[]): void {
    if (!items.length || this.s.granted?.includes(levelId)) return;
    this.s = { ...this.s, inventory: [...this.s.inventory, ...items], granted: [...(this.s.granted ?? []), levelId] };
    this.save();
  }

  /** Future player sets a history variable (or record) to a specific option. */
  choose(id: string, index: number): void {
    this.s = { ...this.s, revisions: { ...this.revisions, [id]: index } };
    this.save();
  }

  resetLevel(): void {
    this.s = { ...this.s, interventions: [], revisions: {} };
    this.save();
  }

  completeLevel(levelCount: number): void {
    const next = this.s.levelIndex + 1;
    this.s = {
      ...this.s,
      inventory: this.available(),
      interventions: [],
      revisions: {},
      levelIndex: Math.min(next, levelCount - 1),
      completed: next >= levelCount,
    };
    this.save();
  }

  restart(): void {
    this.s = this.fresh();
    this.save();
  }

  private fresh(): CampaignState {
    return { version: 1, levelIndex: 0, inventory: [...this.startingInventory], interventions: [], revisions: {}, nextInterventionId: 1, completed: false };
  }

  private load(): CampaignState | null {
    try {
      const raw = this.storage?.getItem(this.key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CampaignState;
      return parsed.version === 1 ? parsed : null;
    } catch {
      return null;
    }
  }

  private save(): void {
    try {
      this.storage?.setItem(this.key, JSON.stringify(this.s));
    } catch {
      /* private mode etc. – the game still works, it just won't persist */
    }
  }
}

function safeLocalStorage(): StorageLike | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}
