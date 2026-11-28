import type {
  EntityInstance,
  EntityState,
  Era,
  FutureDraft,
  Intervention,
  LevelDef,
  TimelineContext,
  TimelineRule,
  WorldState,
} from '../shared/types';
import { registry as defaultRegistry, type Registry } from '../items/registry';
import { rules as defaultRules } from './rules';

export interface Worlds {
  past: WorldState;
  future: WorldState;
}

/**
 * THE TIMELINE ENGINE. A pure, deterministic function:
 *
 *   past   = level entities (era past|both) + entities created by each intervention
 *   future = every past entity aged by its kind's `age()` (default: unchanged)
 *            + level entities authored for the future
 *            then every TimelineRule, in order
 *
 * Same level + same interventions => same worlds. No hidden state.
 */
export function resolveWorlds(
  level: LevelDef,
  interventions: readonly Intervention[],
  registry: Registry = defaultRegistry,
  rules: readonly TimelineRule[] = defaultRules,
): Worlds {
  const ordered = [...interventions].sort((a, b) => a.order - b.order);

  // ---- PAST -------------------------------------------------------------
  const pastInstances: EntityInstance[] = level.entities
    .filter((e) => (e.era ?? 'both') !== 'future')
    .map(({ era: _era, ...e }) => e);

  for (const iv of ordered) {
    const item = registry.items.get(iv.itemId);
    if (!item) throw new Error(`Unknown item "${iv.itemId}" in intervention ${iv.id}`);
    for (const e of item.create(iv)) pastInstances.push({ ...e, sourceInterventionId: iv.id });
  }

  // ---- FUTURE -----------------------------------------------------------
  const env = { temperature: 0, ...level.env };
  const ctx: TimelineContext = { level, interventions: ordered, past: pastInstances, env };

  const survivesToFuture = new Set(
    level.entities.filter((e) => (e.era ?? 'both') === 'past').map((e) => e.id),
  );
  const aged: EntityInstance[] = [];
  for (const e of pastInstances) {
    if (survivesToFuture.has(e.id)) continue; // authored as past-only
    const kind = registry.kinds.get(e.kind);
    const next = kind?.age ? kind.age(e, ctx) : [e];
    for (const n of next) aged.push({ ...n, sourceInterventionId: n.sourceInterventionId ?? e.sourceInterventionId });
  }
  for (const e of level.entities) {
    if (e.era === 'future') {
      const { era: _era, ...rest } = e;
      aged.push(rest);
    }
  }

  const draft: FutureDraft = { entities: aged, env };
  for (const rule of rules) rule.apply(draft, ctx);

  return {
    past: toWorld('past', level, pastInstances, { temperature: 0, ...level.env }, registry),
    future: toWorld('future', level, draft.entities, draft.env, registry),
  };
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
