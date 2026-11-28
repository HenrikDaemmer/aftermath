/**
 * SHARED CONTRACTS
 * ----------------
 * Every module talks to every other module through the types in this file.
 * Both developers depend on it, so change it deliberately:
 *   - prefer ADDING optional fields over renaming/removing,
 *   - give your teammate a heads-up in chat before merging a breaking change.
 *
 * Data flow (one direction only):
 *
 *   LevelDef + Revisions (future player rewrote history)
 *            + Intervention[] (past player used items)  --timeline/resolve-->  { past, future }
 *                                                              |
 *                                    core/ renders + collides  v
 *
 * The future is never edited directly. It is always re-derived from the
 * level's initial state, the history revisions and the interventions.
 */

export type Era = 'past' | 'future';
export type Facing = 1 | -1;
export type ItemId = string;

export interface Vec2 {
  x: number;
  y: number;
}

/** Axis-aligned rectangle. x/y is the TOP-LEFT corner, in level pixels. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * How the core engine treats an entity physically. This is the ONLY thing
 * the physics layer looks at, so new items never need physics code.
 *  - solid:     blocks from every side
 *  - platform:  one-way, you can jump up through it and stand on top
 *  - climbable: hold up/down while overlapping to climb (trees, vines, ladders)
 *  - hazard:    touching it respawns the player (water, spikes, lava)
 *  - none:      purely visual
 */
export type CollisionType = 'solid' | 'platform' | 'climbable' | 'hazard' | 'none';

/**
 * How the core engine draws an entity. `shape` picks a procedural drawing
 * routine in core/render.ts. Set `texture` to an asset key to use a sprite
 * instead once real art exists.
 */
export type VisualShape =
  | 'block'
  | 'water'
  | 'ice'
  | 'trunk'
  | 'canopy'
  | 'plank'
  | 'stone'
  | 'sprout'
  | 'rubble'
  | 'book'
  | 'decor'
  | 'statue'
  | 'plaque'
  | 'key'
  | 'bars'
  | 'facade';

export interface VisualSpec {
  shape: VisualShape;
  color: number;
  accent?: number;
  alpha?: number;
  texture?: string;
  /** Draw order. Higher is in front. Default 0. Players are drawn at 10. */
  depth?: number;
}

/**
 * Raw entity before the kind registry resolves it. This is what level
 * files, item defs, aging functions and rules produce and manipulate.
 */
export interface EntityInstance extends Rect {
  /** Must be unique within one WorldState. Stable ids make diffs and animations work. */
  id: string;
  /** Key into the entity kind registry (items/kinds, items/defs). */
  kind: string;
  tags?: string[];
  /** Free-form per-instance data, e.g. { height: 220 } for a tree, { recordId } for a history book. */
  props?: Record<string, number | string | boolean>;
  /** Set automatically for entities created by an item. */
  sourceInterventionId?: string;
}

/** Fully resolved entity. Core consumes only this. */
export interface EntityState extends EntityInstance {
  label: string;
  collision: CollisionType;
  visual: VisualSpec;
}

/** Global environmental conditions of one era, e.g. temperature, waterLevel. */
export type EnvState = Record<string, number>;

export interface WorldState {
  era: Era;
  levelId: string;
  width: number;
  height: number;
  spawn: Vec2;
  exit: Rect;
  entities: EntityState[];
  env: EnvState;
}

// ---------------------------------------------------------------------------
// Level system
// ---------------------------------------------------------------------------

/** An entity placed by the level designer. */
export interface LevelEntity extends EntityInstance {
  /**
   * Which era the entity is authored in. Default 'both'.
   *  - 'both':   exists in the past and is AGED into the future like anything else
   *  - 'past':   exists only in the past (it is gone 100 years later)
   *  - 'future': exists only in the future (a baseline change nobody caused)
   */
  era?: Era | 'both';
}

export interface LevelDef {
  id: string;
  /** Sort key for the campaign. Levels load in ascending order. */
  order: number;
  name: string;
  /** One line shown in the HUD. */
  hint?: string;
  width: number;
  height: number;
  spawns: Record<Era, Vec2>;
  exits: Record<Era, Rect>;
  entities: LevelEntity[];
  /** Starting environment of the past. Rules may change it in the future. */
  env?: EnvState;
  /** History records the FUTURE player can rewrite to change the past. */
  records?: HistoryRecord[];
  /**
   * How society reacted to the past (future-only consequences), the chronicle
   * and its end-of-level reveal. See timeline/history.ts.
   */
  history?: HistoryDef;
  /** The two years shown for this level. Default 1926 / 2026. */
  years?: { past: number; future: number };
  /**
   * Tutorial levels show the future consequences of past actions (ripple,
   * 2026 preview, story toasts). Puzzle levels hide them: the future simply
   * IS different and players have to notice. Default false.
   */
  revealConsequences?: boolean;
  /** First-time prompts per player, shown until that player first acts. */
  tutorial?: Partial<Record<Era, string>>;
  /** Items added to the campaign inventory the first time this level is played. */
  grants?: ItemId[];
  /** Exits that need something first, e.g. the future player must carry a key. */
  exitRequires?: Partial<Record<Era, { pickup: string; lockedText: string }>>;
  /** Intended solution and design intent, for teammates and reviewers (shown in the level report). */
  designNotes?: string;
  /** One known solution. Used by the level report (and handy for tests). */
  exampleSolution?: {
    items: { itemId: ItemId; x: number; y: number; facing: Facing }[];
    revisions?: Revisions;
  };
}

// ---------------------------------------------------------------------------
// History records: how the FUTURE changes the PAST
// ---------------------------------------------------------------------------

/**
 * One version of history. Choosing it changes the level's baseline: what was
 * "always" there in the past. Because the past changed, the future is
 * re-derived too, so causality stays one-directional and deterministic.
 */
export interface HistoryVariant {
  /** What the chronicle says, e.g. "1926: Villagers carved steps into Raven Cliff." */
  text: string;
  /** Extra baseline entities that exist in this version of history. */
  add?: LevelEntity[];
  /** Ids of baseline level entities that never existed in this version. */
  remove?: string[];
  /** Overrides to the past environment in this version. */
  env?: EnvState;
}

/**
 * A history book (lectern) in the FUTURE. The future player stands at it and
 * rewrites it, cycling through `variants`. Variant 0 is the original history.
 */
export interface HistoryRecord {
  id: string;
  title: string;
  /** Where the lectern stands in the future (feet position, level pixels). */
  x: number;
  y: number;
  variants: HistoryVariant[];
}

/** Chosen variant per record id, for the current level. Missing = 0. */
export type Revisions = Record<string, number>;

// ---------------------------------------------------------------------------
// Historical causality: how society reacted (future only)
// ---------------------------------------------------------------------------

/**
 * A historical development the future player can rewrite, e.g. "post-war
 * reconstruction prioritised [modernisation / cultural preservation]".
 * Option 0 is the default. The chosen index is stored in Revisions under `id`.
 */
export interface HistoryVariable {
  id: string;
  options: { id: string; text: string }[];
}

/**
 * One page of the chronicle, standing on a lectern in the FUTURE. `text`
 * embeds editable phrases as {variableId}. Keep it to 1-2 sentences.
 */
export interface HistoryPassage {
  id: string;
  title: string;
  /** Lectern position (feet), level pixels. */
  x: number;
  y: number;
  text: string;
  /** A vague archive note shown under the passage during play. */
  note?: string;
}

/** A fact about what the PAST player did, derived from interventions. */
export interface HistoryFact {
  id: string;
  item: ItemId;
  /** Only counts if the item was used while touching this past entity. */
  inside?: string;
}

/**
 * A condition over the historical state. Every given part must match.
 * Choice values may be option ids (variables) or variant indexes (records);
 * an array means "any of these".
 */
export interface HistoryCondition {
  choice?: Record<string, string | number | (string | number)[]>;
  fact?: Record<string, boolean>;
  fate?: Record<string, string | string[]>;
  any?: HistoryCondition[];
  not?: HistoryCondition;
}

/** Future-only changes: baseline/aged entities removed, new ones added. */
export interface WorldChange {
  add?: LevelEntity[];
  remove?: string[];
}

/**
 * What became of one subject (a statue, a building…). `rules` are checked in
 * order and the first match picks the state; map every combination onto a
 * handful of hand-authored states instead of simulating.
 */
export interface HistoryFate {
  id: string;
  rules: { when?: HistoryCondition; state: string }[];
  states: Record<string, WorldChange>;
}

export interface ChronicleEntry {
  year: number | string;
  text: string;
  when?: HistoryCondition;
  /** Shown instead of `text` during play (vague). Omit to keep the entry secret until the end. */
  vague?: string;
}

export interface HistoryDef {
  variables?: HistoryVariable[];
  passages?: HistoryPassage[];
  facts?: HistoryFact[];
  fates?: HistoryFate[];
  /** Extra consequences, typically combinations (an item AND a historical choice). */
  effects?: { when: HistoryCondition; change: WorldChange }[];
  /** Deterministic event chain. Text may use {past}, {future} and {gap}. */
  chronicle?: ChronicleEntry[];
}

/** The evaluated historical state of a timeline. */
export interface HistoryState {
  facts: Record<string, boolean>;
  /** Variable id -> option id; record id -> variant index (as string). */
  choices: Record<string, string>;
  fates: Record<string, string>;
}

// ---------------------------------------------------------------------------
// Items & entity kinds
// ---------------------------------------------------------------------------

/** One use of an item by the past player. Stored in campaign state. */
export interface Intervention {
  id: string;
  itemId: ItemId;
  /** Player's feet position when the item was used. */
  x: number;
  y: number;
  facing: Facing;
  /** Monotonic order within the level, so resolution is deterministic. */
  order: number;
}

/** What placement rules can ask about the past world at the moment of placing. */
export interface PlacementContext {
  past: WorldState;
  x: number;
  y: number;
  facing: Facing;
  onGround: boolean;
  /** True if a solid or platform entity covers this point. */
  isSolidAt(x: number, y: number): boolean;
  /** Tags of all entities covering this point. */
  tagsAt(x: number, y: number): string[];
}

/** Context passed to aging functions and rules. */
export interface TimelineContext {
  level: LevelDef;
  revisions: Readonly<Revisions>;
  interventions: readonly Intervention[];
  /** The resolved past, for reference. Do not mutate. */
  past: readonly EntityInstance[];
  /** Environment of the future (rules may already have changed it). */
  env: EnvState;
}

export interface EntityKindDef {
  kind: string;
  /** Human readable, used in notifications. */
  label: string;
  collision: CollisionType;
  visual: VisualSpec;
  /** Tags every instance of this kind gets, e.g. ['soil'], ['wood']. */
  tags?: string[];
  /**
   * What this entity becomes 100 years later. Return [] to make it vanish,
   * [e] to keep it (default), or new entities to transform it.
   * MUST be deterministic: same input, same output.
   */
  age?(e: EntityInstance, ctx: TimelineContext): EntityInstance[];
}

export interface ItemDef {
  id: ItemId;
  name: string;
  description: string;
  icon: { color: number; glyph: string };
  /** Shown when the item is used: what the future player will discover. Only on levels that reveal consequences. */
  story?: string;
  /** Shown to the past player when used, on every level. Must not spoil the future. */
  usedText?: string;
  /** Return null if placement is allowed here, otherwise a short reason. */
  canPlace(ctx: PlacementContext): string | null;
  /** Past-world entities created by this intervention. MUST be deterministic. */
  create(iv: Intervention): EntityInstance[];
}

/** Module shape for files in items/defs/ and items/kinds/ (auto-registered). */
export interface ContentModule {
  item?: ItemDef;
  kinds?: EntityKindDef[];
}

// ---------------------------------------------------------------------------
// Timeline rules (cross-entity interactions)
// ---------------------------------------------------------------------------

/** The future being built. Rules may freely mutate entities and env. */
export interface FutureDraft {
  entities: EntityInstance[];
  env: EnvState;
}

/**
 * A rule runs after every entity has been aged. Use it for interactions
 * between things: beavers + vegetation -> dam, factory -> warming -> melted ice.
 */
export interface TimelineRule {
  id: string;
  /** Lower runs first. Default 100. */
  order?: number;
  apply(draft: FutureDraft, ctx: TimelineContext): void;
}

// ---------------------------------------------------------------------------
// Campaign
// ---------------------------------------------------------------------------

export interface CampaignState {
  version: 1;
  levelIndex: number;
  /** Items available at the START of the current level (committed inventory). */
  inventory: ItemId[];
  /** Interventions made in the current, unfinished level. */
  interventions: Intervention[];
  /** History rewrites made by the future player in the current level. */
  revisions?: Revisions;
  /** Level ids whose `grants` were already added to the inventory. */
  granted?: string[];
  nextInterventionId: number;
  completed: boolean;
}

export interface WorldDiff {
  added: EntityState[];
  removed: EntityState[];
}
