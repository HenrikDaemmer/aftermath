import type { EntityInstance, EntityState, Era, Facing, Intervention, ItemId, LevelDef, Vec2, WorldDiff } from '../shared/types';
import { Emitter } from '../shared/emitter';
import { CampaignStore } from '../campaign/CampaignStore';
import { STARTING_INVENTORY } from '../campaign/config';
import { levels as allLevels } from '../levels/registry';
import { getItem } from '../items/registry';
import { resolveWorlds, type Worlds } from '../timeline/resolve';
import { diffWorlds } from '../timeline/diff';
import { makePlacementContext } from '../timeline/placement';
import { chronicle, levelYears, type ChronicleLine } from '../timeline/history';

export type ToastTone = 'info' | 'warn' | 'success' | 'time';

/** One inventory slot. Slots keep their order for the whole level; used ones stay greyed out in place. */
export interface InventorySlot {
  itemId: ItemId;
  used: boolean;
}

/** What the selected item would do if used right here, right now. */
export interface ItemPreview {
  itemId: ItemId;
  /** What appears in the past (the ghost at the player's feet). */
  entities: EntityInstance[];
  /** Null if allowed here, otherwise why not. */
  reason: string | null;
  /** What would appear in the future because of it (empty when not allowed, or when the level hides consequences). */
  future: EntityState[];
}

/** A piece of a chronicle page: plain text, or an editable phrase. */
export type PageSegment = { text: string } | { varId: string; options: string[]; selected: number };

/** One page of the history book, as the future player reads it. */
export interface BookPage {
  id: string;
  title: string;
  segments: PageSegment[];
  /** Vague archive note under the passage. */
  note?: string;
  /** Partial chronicle of the current timeline (vague entries only). */
  fragments: ChronicleLine[];
}

export interface SessionEvents extends Record<string, unknown> {
  /** A level (re)started: rebuild both eras from scratch, respawn players. */
  'level:loaded': { level: LevelDef; worlds: Worlds; index: number; total: number };
  /**
   * The worlds changed: animate the diff. `cause` says which era acted and
   * where, so the OTHER era can show the time ripple there.
   */
  'worlds:changed': { worlds: Worlds; diff: Record<Era, WorldDiff>; cause: { era: Era; at: Vec2 } };
  /** The future player is standing at a chronicle (or left it: null). */
  'record:focus': { id: string; title: string } | null;
  /** The history book opened, changed or closed (page null = closed). */
  'book:changed': { page: BookPage | null };
  /** A phrase was rewritten. */
  'history:rewritten': { varId: string; text: string };
  'inventory:changed': { available: ItemId[]; used: ItemId[]; selected: ItemId | null; slots: InventorySlot[]; selectedSlot: number };
  /** `era` picks which half of the screen shows it (default: future, the shared message area). */
  toast: { text: string; tone: ToastTone; era?: Era };
  'exits:changed': Record<Era, boolean>;
  /** A player did their first meaningful action this level (dismisses the tutorial prompt). */
  'tutorial:done': { era: Era };
  'pickup': { kind: string; label: string };
  'level:complete': { level: LevelDef; isLast: boolean; chronicle: ChronicleLine[] };
}

/**
 * Glue between the pure logic (campaign + timeline) and the Phaser scenes.
 * Phaser-free on purpose. Scenes call methods; the session emits events.
 */
export class Session extends Emitter<SessionEvents> {
  readonly store: CampaignStore;
  level!: LevelDef;
  worlds!: Worlds;
  /** Index into inventorySlots(). Always points at an unused slot when one exists. */
  selectedSlot = 0;
  /** Last preview computed for the past player; the future scene draws its `future` part. */
  currentPreview: ItemPreview | null = null;
  private previewCache?: { key: string; worlds: Worlds; value: ItemPreview };
  atExit: Record<Era, boolean> = { past: false, future: false };
  focusedRecord: string | null = null;
  /** The history book is open: the future player stands still and reads. */
  bookOpen = false;
  /** Things the future player picked up this level (entity kinds tagged 'pickup'). */
  readonly carried = new Set<string>();
  tutorialDone: Record<Era, boolean> = { past: false, future: false };
  levelComplete = false;
  private lockedNoticeShown: Partial<Record<Era, boolean>> = {};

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

  /** The two years of the current level. */
  get years(): { past: number; future: number } {
    return levelYears(this.level);
  }

  /** Tutorial levels show what past actions do to the future; puzzle levels hide it. */
  get revealsConsequences(): boolean {
    return this.level.revealConsequences ?? false;
  }

  loadCurrentLevel(): void {
    this.level = this.levels[this.levelIndex];
    this.store.grant(this.level.id, this.level.grants ?? []);
    this.worlds = this.resolve();
    this.focusedRecord = null;
    this.bookOpen = false;
    this.carried.clear();
    this.tutorialDone = { past: false, future: false };
    this.lockedNoticeShown = {};
    this.atExit = { past: false, future: false };
    this.levelComplete = false;
    this.currentPreview = null;
    this.ensureSelection();
    this.emit('level:loaded', { level: this.level, worlds: this.worlds, index: this.levelIndex, total: this.levels.length });
    this.emitInventory();
    this.emit('book:changed', { page: null });
  }

  // ---- inventory -----------------------------------------------------------

  /** Inventory in a stable order for this level, with what has been used so far. */
  inventorySlots(): InventorySlot[] {
    const usedLeft = [...this.store.usedThisLevel()];
    return this.store.state.inventory.map((itemId) => {
      const i = usedLeft.indexOf(itemId);
      if (i >= 0) usedLeft.splice(i, 1);
      return { itemId, used: i >= 0 };
    });
  }

  selectedItem(): ItemId | null {
    const slot = this.inventorySlots()[this.selectedSlot];
    return slot && !slot.used ? slot.itemId : null;
  }

  /** Move the selection to the next (or previous) unused slot. */
  cycleSelection(dir: 1 | -1): void {
    this.selectedSlot = nextUnusedSlot(this.inventorySlots(), this.selectedSlot, dir);
    this.emitInventory();
  }

  /** Select a slot directly (number keys). Used slots cannot be selected. */
  selectSlot(index: number): void {
    const slot = this.inventorySlots()[index];
    if (!slot) return;
    if (slot.used) {
      this.emit('toast', { text: `${getItem(slot.itemId).name} is already used.`, tone: 'warn', era: 'past' });
      return;
    }
    this.selectedSlot = index;
    this.emitInventory();
  }

  /**
   * What the selected item would create here, whether it is allowed, and (on
   * levels that reveal consequences) what it would become in the future.
   * The future part is computed with the real timeline engine, so it never lies.
   */
  preview(x: number, y: number, facing: Facing, onGround: boolean): ItemPreview | null {
    const id = this.selectedItem();
    if (!id || this.levelComplete) return (this.currentPreview = null);
    const rx = Math.round(x), ry = Math.round(y);
    const key = `${id}|${rx}|${ry}|${facing}|${onGround}`;
    if (this.previewCache?.key === key && this.previewCache.worlds === this.worlds) return (this.currentPreview = this.previewCache.value);

    const item = getItem(id);
    const ctx = makePlacementContext(this.worlds.past, x, y, facing, onGround);
    const ivs = this.store.state.interventions;
    const probe: Intervention = { id: 'preview', itemId: id, x: rx, y: ry, facing, order: ivs.length };
    const reason = item.canPlace(ctx);
    let future: EntityState[] = [];
    if (reason === null && this.revealsConsequences) {
      const next = resolveWorlds(this.level, [...ivs, probe], this.store.revisions);
      future = diffWorlds(this.worlds.future, next.future).added;
    }
    const value: ItemPreview = { itemId: id, entities: item.create(probe), reason, future };
    this.previewCache = { key, worlds: this.worlds, value };
    return (this.currentPreview = value);
  }

  /** Past player uses the selected item. */
  useSelected(x: number, y: number, facing: Facing, onGround: boolean): boolean {
    const id = this.selectedItem();
    if (!id || this.levelComplete) return false;
    const item = getItem(id);
    const reason = item.canPlace(makePlacementContext(this.worlds.past, x, y, facing, onGround));
    if (reason) {
      this.emit('toast', { text: `${item.name}: ${reason}`, tone: 'warn', era: 'past' });
      return false;
    }
    this.store.use(id, x, y, facing);
    this.recompute({ era: 'past', at: { x, y } });
    this.ensureSelection();
    this.emitInventory();
    if (item.usedText) this.emit('toast', { text: item.usedText, tone: 'info', era: 'past' });
    if (item.story && this.revealsConsequences) this.emit('toast', { text: item.story, tone: 'time' });
    this.markTutorialDone('past');
    return true;
  }

  // ---- history book (future player) ------------------------------------------

  /** Called every frame by the future scene with the chronicle the player stands at, if any. */
  setFocusedRecord(id: string | null): void {
    if (id === this.focusedRecord) return;
    this.focusedRecord = id;
    if (!id && this.bookOpen) this.closeBook();
    const title = id ? this.lectern(id)?.title : undefined;
    this.emit('record:focus', id && title ? { id, title } : null);
  }

  openBook(): boolean {
    if (!this.focusedRecord || this.levelComplete || this.bookOpen) return false;
    this.bookOpen = true;
    this.emit('book:changed', { page: this.bookPage(this.focusedRecord) });
    this.markTutorialDone('future');
    return true;
  }

  closeBook(): void {
    if (!this.bookOpen) return;
    this.bookOpen = false;
    this.emit('book:changed', { page: null });
  }

  /** The page of a lectern, with its editable phrases and the partial chronicle. */
  bookPage(id: string): BookPage | null {
    const fragments = chronicle(this.level, this.worlds.history, false);
    const record = this.level.records?.find((r) => r.id === id);
    if (record) {
      const selected = this.store.revisions[record.id] ?? 0;
      return { id, title: record.title, segments: [{ varId: record.id, options: record.variants.map((v) => v.text), selected }], fragments };
    }
    const passage = this.level.history?.passages?.find((p) => p.id === id);
    if (!passage) return null;
    const segments: PageSegment[] = [];
    const re = /\{(\w+)\}/g;
    let last = 0;
    for (let m = re.exec(passage.text); m; m = re.exec(passage.text)) {
      if (m.index > last) segments.push({ text: passage.text.slice(last, m.index) });
      const variable = this.level.history?.variables?.find((v) => v.id === m![1]);
      if (variable) segments.push({ varId: variable.id, options: variable.options.map((o) => o.text), selected: this.store.revisions[variable.id] ?? 0 });
      else segments.push({ text: m[0] });
      last = m.index + m[0].length;
    }
    if (last < passage.text.length) segments.push({ text: passage.text.slice(last) });
    return { id, title: passage.title, segments, note: passage.note, fragments };
  }

  /** Future player rewrites one phrase of history. Returns false if nothing changed. */
  rewrite(varId: string, index: number): boolean {
    if (this.levelComplete) return false;
    const record = this.level.records?.find((r) => r.id === varId);
    const variable = this.level.history?.variables?.find((v) => v.id === varId);
    const options = record ? record.variants.map((v) => v.text) : variable?.options.map((o) => o.text);
    if (!options || index < 0 || index >= options.length) return false;
    if ((this.store.revisions[varId] ?? 0) === index) return false;
    this.store.choose(varId, index);
    const at = this.lectern(this.focusedRecord ?? varId) ?? { x: 0, y: 0 };
    this.recompute({ era: 'future', at: { x: at.x, y: at.y } });
    this.emit('history:rewritten', { varId, text: options[index] });
    if (this.bookOpen && this.focusedRecord) this.emit('book:changed', { page: this.bookPage(this.focusedRecord) });
    return true;
  }

  private lectern(id: string): { x: number; y: number; title: string } | undefined {
    return this.level.records?.find((r) => r.id === id) ?? this.level.history?.passages?.find((p) => p.id === id);
  }

  // ---- pickups & exits -------------------------------------------------------

  /** The future player touched something tagged 'pickup'. */
  pickUp(e: EntityState): void {
    if (this.carried.has(e.kind) || this.levelComplete) return;
    this.carried.add(e.kind);
    this.emit('pickup', { kind: e.kind, label: e.label });
    this.emit('toast', { text: `You found ${e.label}!`, tone: 'success' });
  }

  setAtExit(era: Era, value: boolean): void {
    if (this.levelComplete) return;
    const need = this.level.exitRequires?.[era];
    if (value && need && !this.carried.has(need.pickup)) {
      if (!this.lockedNoticeShown[era]) this.emit('toast', { text: need.lockedText, tone: 'warn', era });
      this.lockedNoticeShown[era] = true;
      value = false;
    } else if (!value) {
      this.lockedNoticeShown[era] = false;
    }
    if (this.atExit[era] === value) return;
    this.atExit = { ...this.atExit, [era]: value };
    this.emit('exits:changed', this.atExit);
    if (this.atExit.past && this.atExit.future) {
      this.levelComplete = true;
      this.closeBook();
      this.emit('level:complete', {
        level: this.level,
        isLast: this.levelIndex >= this.levels.length - 1,
        chronicle: chronicle(this.level, this.worlds.history, true),
      });
    }
  }

  // ---- level flow ----------------------------------------------------------

  /** After the level-complete screen. */
  advance(): void {
    if (!this.levelComplete) return;
    this.store.completeLevel(this.levels.length);
    if (this.campaignComplete) return; // UI shows the campaign-complete screen
    this.selectedSlot = 0;
    this.loadCurrentLevel();
  }

  resetLevel(): void {
    const recovered = this.store.usedThisLevel().length;
    const rewrites = Object.values(this.store.revisions).some((v) => v > 0);
    this.store.resetLevel();
    this.loadCurrentLevel();
    const parts = ['Level reset.'];
    if (recovered) parts.push(`${recovered} item${recovered > 1 ? 's' : ''} recovered.`);
    if (rewrites) parts.push('History restored.');
    this.emit('toast', { text: parts.join(' '), tone: 'info' });
  }

  restartCampaign(): void {
    this.store.restart();
    this.selectedSlot = 0;
    this.loadCurrentLevel();
    this.emit('toast', { text: 'Campaign restarted. All items restored.', tone: 'info' });
  }

  private markTutorialDone(era: Era): void {
    if (this.tutorialDone[era]) return;
    this.tutorialDone = { ...this.tutorialDone, [era]: true };
    this.emit('tutorial:done', { era });
  }

  private resolve(): Worlds {
    return resolveWorlds(this.level, this.store.state.interventions, this.store.revisions);
  }

  /** Re-derive both eras and broadcast the diff. Returns whether the other era changed. */
  private recompute(cause: { era: Era; at: Vec2 }): boolean {
    const prev = this.worlds;
    this.worlds = this.resolve();
    const diff = { past: diffWorlds(prev.past, this.worlds.past), future: diffWorlds(prev.future, this.worlds.future) };
    this.emit('worlds:changed', { worlds: this.worlds, diff, cause });
    const other = diff[cause.era === 'past' ? 'future' : 'past'];
    return other.added.length + other.removed.length > 0;
  }

  /** Keep the selection on an unused slot: stay put if possible, else move to the next one to the right. */
  private ensureSelection(): void {
    const slots = this.inventorySlots();
    if (!slots.length) return void (this.selectedSlot = 0);
    this.selectedSlot = Math.min(Math.max(0, this.selectedSlot), slots.length - 1);
    if (slots[this.selectedSlot].used) this.selectedSlot = nextUnusedSlot(slots, this.selectedSlot, 1);
  }

  private emitInventory(): void {
    this.emit('inventory:changed', {
      available: this.store.available(),
      used: this.store.usedThisLevel(),
      selected: this.selectedItem(),
      slots: this.inventorySlots(),
      selectedSlot: this.selectedSlot,
    });
  }
}

/** The next unused slot after `from` in direction `dir` (wrapping). Returns `from` if every slot is used. */
function nextUnusedSlot(slots: InventorySlot[], from: number, dir: 1 | -1): number {
  const n = slots.length;
  for (let step = 1; step <= n; step++) {
    const i = (((from + dir * step) % n) + n) % n;
    if (!slots[i].used) return i;
  }
  return from;
}

let instance: Session | null = null;
export const getSession = (): Session => (instance ??= new Session());
