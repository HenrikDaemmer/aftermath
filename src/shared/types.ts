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
 *   LevelDef + Intervention[]  --timeline/resolve-->  { past: WorldState, future: WorldState }
 *                                                              |
 *                                    core/ renders + collides  v
 *
 * The future is never edited directly. It is always re-derived from the
 * level's initial state plus the interventions the past player has made.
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
  | 'decor';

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
  /** Free-form per-instance data, e.g. { height: 220 } for a tree. */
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
  /** Shown when the item is used: what the future player will discover. */
  story?: string;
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
  nextInterventionId: number;
  completed: boolean;
}

export interface WorldDiff {
  added: EntityState[];
  removed: EntityState[];
}
