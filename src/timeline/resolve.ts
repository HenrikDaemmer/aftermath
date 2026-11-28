import type {
  EntityInstance,
  HistoryState,
  EntityState,
  Era,
  FutureDraft,
  Intervention,
  LevelDef,
  LevelEntity,
  Revisions,
  TimelineContext,
  TimelineRule,
  WorldState,
} from '../shared/types';
import { registry as defaultRegistry, type Registry } from '../items/registry';
import { rules as defaultRules } from './rules';
import { applyChanges, evaluateHistory, historyChanges } from './history';

export interface Worlds {
  past: WorldState;
  future: WorldState;
  /** Facts, history choices and fates of this timeline (for the chronicle). */
  history: HistoryState;
}

/**
 * THE TIMELINE ENGINE. A pure, deterministic function:
 *
 *   history = level entities with the future player's revisions applied
 *   past   = history entities (era past|both) + entities created by each intervention
 *   future = every past entity aged by its kind's `age()` (default: unchanged)
 *            + level entities authored for the future
 *            + how society reacted (level.history: fates and effects, future only)
 *            then every TimelineRule, in order
 *
 * Same level + revisions + interventions => same worlds. No hidden state.
 */
export function resolveWorlds(
  level: LevelDef,
  interventions: readonly Intervention[],
  revisions: Readonly<Revisions> = {},
  registry: Registry = defaultRegistry,
  rules: readonly TimelineRule[] = defaultRules,
): Worlds {
  const ordered = [...interventions].sort((a, b) => a.order - b.order);
  const history = applyRevisions(level, revisions);

  // ---- PAST -------------------------------------------------------------
  const pastInstances: EntityInstance[] = history.entities
    .filter((e) => (e.era ?? 'both') !== 'future')
    .map(({ era: _era, ...e }) => e);

  for (const iv of ordered) {
    const item = registry.items.get(iv.itemId);
    if (!item) throw new Error(`Unknown item "${iv.itemId}" in intervention ${iv.id}`);
    for (const e of item.create(iv)) pastInstances.push({ ...e, sourceInterventionId: iv.id });
  }

  // ---- FUTURE -----------------------------------------------------------
  const env = { temperature: 0, ...history.env };
  const ctx: TimelineContext = { level, revisions, interventions: ordered, past: pastInstances, env };

  const survivesToFuture = new Set(
    history.entities.filter((e) => (e.era ?? 'both') === 'past').map((e) => e.id),
  );
  const aged: EntityInstance[] = [];
  for (const e of pastInstances) {
    if (survivesToFuture.has(e.id)) continue; // authored as past-only
    const kind = registry.kinds.get(e.kind);
    const next = kind?.age ? kind.age(e, ctx) : [e];
    for (const n of next) aged.push({ ...n, sourceInterventionId: n.sourceInterventionId ?? e.sourceInterventionId });
  }
  for (const e of history.entities) {
    if (e.era === 'future') {
      const { era: _era, ...rest } = e;
      aged.push(rest);
    }
  }
  // History books stand in the future, where the future player can rewrite them.
  const lecterns = [...(level.records ?? []), ...(level.history?.passages ?? [])];
  for (const r of lecterns) {
    aged.push({ id: `record:${r.id}`, kind: 'history-book', x: r.x - 16, y: r.y - 46, w: 32, h: 46, props: { recordId: r.id, title: r.title } });
  }

  // How society reacted to the past. Only ever edits the future.
  const historyState = evaluateHistory(level, ordered, revisions, pastInstances);
  const reacted = applyChanges(aged, historyChanges(level, historyState));

  const draft: FutureDraft = { entities: reacted, env };
  for (const rule of rules) rule.apply(draft, ctx);

  return {
    past: toWorld('past', level, pastInstances, { temperature: 0, ...history.env }, registry),
    future: toWorld('future', level, draft.entities, draft.env, registry),
    history: historyState,
  };
}

/** The level as it "always was", given which version of each history record is chosen. */
export function applyRevisions(level: LevelDef, revisions: Readonly<Revisions>): { entities: LevelEntity[]; env: Record<string, number> } {
  let entities = [...level.entities];
  let env = { ...level.env };
  for (const record of level.records ?? []) {
    const variant = record.variants[revisions[record.id] ?? 0] ?? record.variants[0];
    if (!variant) continue;
    if (variant.remove?.length) entities = entities.filter((e) => !variant.remove!.includes(e.id));
    if (variant.add) entities.push(...variant.add);
    if (variant.env) env = { ...env, ...variant.env };
  }
  return { entities, env };
}

function toWorld(
  era: Era,
  level: LevelDef,
  instances: EntityInstance[],
  env: Record<string, number>,
  registry: Registry,
): WorldState {
  const seen = new Set<string>();
  const entities: EntityState[] = instances.map((e) => {
    if (seen.has(e.id)) throw new Error(`Duplicate entity id "${e.id}" in ${era} of ${level.id}`);
    seen.add(e.id);
    const kind = registry.kinds.get(e.kind);
    if (!kind) throw new Error(`Unknown entity kind "${e.kind}" (entity ${e.id}). Define it in src/items/.`);
    return {
      ...e,
      tags: [...(kind.tags ?? []), ...(e.tags ?? [])],
      label: kind.label,
      collision: kind.collision,
      visual: kind.visual,
    };
  });
  return {
    era,
    levelId: level.id,
    width: level.width,
    height: level.height,
    spawn: level.spawns[era],
    exit: level.exits[era],
    entities,
    env: { ...env },
  };
}
