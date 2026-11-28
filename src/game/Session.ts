import type { EntityInstance, Era, Facing, Intervention, ItemDef, ItemId, LevelDef, WorldDiff } from '../shared/types';
import { Emitter } from '../shared/emitter';
import { CampaignStore } from '../campaign/CampaignStore';
import { STARTING_INVENTORY } from '../campaign/config';
import { levels as allLevels } from '../levels/registry';
import { getItem } from '../items/registry';
import { resolveWorlds, type Worlds } from '../timeline/resolve';
import { diffWorlds } from '../timeline/diff';
import { makePlacementContext } from '../timeline/placement';

export type ToastTone = 'info' | 'warn' | 'success' | 'time';

export interface SessionEvents extends Record<string, unknown> {
  /** A level (re)started: rebuild both eras from scratch, respawn players. */
  'level:loaded': { level: LevelDef; worlds: Worlds; index: number; total: number };
  /** An intervention changed the worlds: animate the diff. */
  'worlds:changed': { worlds: Worlds; diff: Record<Era, WorldDiff>; intervention: Intervention; item: ItemDef };
  'inventory:changed': { available: ItemId[]; used: ItemId[]; selected: ItemId | null };
  toast: { text: string; tone: ToastTone };
  'exits:changed': Record<Era, boolean>;
  'level:complete': { level: LevelDef; isLast: boolean };
}

/**
 * Glue between the pure logic (campaign + timeline) and the Phaser scenes.
 * Phaser-free on purpose. Scenes call methods; the session emits events.
 */
export class Session extends Emitter<SessionEvents> {
  readonly store: CampaignStore;
  level!: LevelDef;
  worlds!: Worlds;
  selectedIndex = 0;
  atExit: Record<Era, boolean> = { past: false, future: false };
  levelComplete = false;

  constructor(readonly levels: LevelDef[] = allLevels, store = new CampaignStore(STARTING_INVENTORY)) {
    super();
    if (levels.length === 0) throw new Error('No levels found in src/levels/defs/');
    this.store = store;
  }

  get campaignComplete(): boolean {
    return this.store.state.completed;
  }

  get levelIndex(): number {
    return Math.min(this.store.levelIndex, this.levels.length - 1);
  }

  loadCurrentLevel(): void {
    this.level = this.levels[this.levelIndex];
    this.worlds = resolveWorlds(this.level, this.store.state.interventions);
    this.atExit = { past: false, future: false };
    this.levelComplete = false;
    this.clampSelection();
    this.emit('level:loaded', { level: this.level, worlds: this.worlds, index: this.levelIndex, total: this.levels.length });
    this.emitInventory();
  }

  // ---- inventory -----------------------------------------------------------

  selectedItem(): ItemId | null {
    const a = this.store.available();
    return a.length ? a[this.selectedIndex % a.length] : null;
  }

  cycleSelection(dir: 1 | -1): void {
    const n = this.store.available().length;
    if (n === 0) return;
    this.selectedIndex = (this.selectedIndex + dir + n) % n;
    this.emitInventory();
  }

  /** What the selected item would create here, and whether it is allowed. Used for the ghost preview. */
  preview(x: number, y: number, facing: Facing, onGround: boolean): { entities: EntityInstance[]; reason: string | null } | null {
    const id = this.selectedItem();
    if (!id || this.levelComplete) return null;
    const item = getItem(id);
    const ctx = makePlacementContext(this.worlds.past, x, y, facing, onGround);
    const probe: Intervention = { id: 'preview', itemId: id, x: Math.round(x), y: Math.round(y), facing, order: 0 };
    return { entities: item.create(probe), reason: item.canPlace(ctx) };
  }

  /** Past player uses the selected item. */
  useSelected(x: number, y: number, facing: Facing, onGround: boolean): boolean {
    const id = this.selectedItem();
    if (!id || this.levelComplete) return false;
    const item = getItem(id);
    const reason = item.canPlace(makePlacementContext(this.worlds.past, x, y, facing, onGround));
    if (reason) {
      this.emit('toast', { text: `${item.name}: ${reason}`, tone: 'warn' });
      return false;
    }
    const intervention = this.store.use(id, x, y, facing);
    const prev = this.worlds;
    this.worlds = resolveWorlds(this.level, this.store.state.interventions);
    const diff = { past: diffWorlds(prev.past, this.worlds.past), future: diffWorlds(prev.future, this.worlds.future) };
    this.clampSelection();
    this.emit('worlds:changed', { worlds: this.worlds, diff, intervention, item });
    this.emitInventory();
    if (item.story) this.emit('toast', { text: item.story, tone: 'time' });
    return true;
  }

  // ---- level flow ----------------------------------------------------------

  setAtExit(era: Era, value: boolean): void {
    if (this.atExit[era] === value || this.levelComplete) return;
    this.atExit = { ...this.atExit, [era]: value };
    this.emit('exits:changed', this.atExit);
    if (this.atExit.past && this.atExit.future) {
      this.levelComplete = true;
      this.emit('level:complete', { level: this.level, isLast: this.levelIndex >= this.levels.length - 1 });
    }
  }

  /** After the level-complete screen. */
  advance(): void {
    if (!this.levelComplete) return;
    this.store.completeLevel(this.levels.length);
    if (this.campaignComplete) return; // UI shows the campaign-complete screen
    this.selectedIndex = 0;
    this.loadCurrentLevel();
  }

  resetLevel(): void {
    const recovered = this.store.usedThisLevel().length;
    this.store.resetLevel();
    this.loadCurrentLevel();
    this.emit('toast', {
      text: recovered ? `Level reset. ${recovered} item${recovered > 1 ? 's' : ''} recovered.` : 'Level reset.',
      tone: 'info',
    });
  }

  restartCampaign(): void {
    this.store.restart();
    this.selectedIndex = 0;
    this.loadCurrentLevel();
    this.emit('toast', { text: 'Campaign restarted. All items restored.', tone: 'info' });
  }

  private clampSelection(): void {
    const n = this.store.available().length;
    this.selectedIndex = n ? Math.min(this.selectedIndex, n - 1) : 0;
  }

  private emitInventory(): void {
    this.emit('inventory:changed', {
      available: this.store.available(),
      used: this.store.usedThisLevel(),
      selected: this.selectedItem(),
    });
  }
}

let instance: Session | null = null;
export const getSession = (): Session => (instance ??= new Session());
