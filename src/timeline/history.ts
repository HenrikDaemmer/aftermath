import type {
  EntityInstance,
  HistoryCondition,
  HistoryState,
  Intervention,
  LevelDef,
  LevelEntity,
  Revisions,
  WorldChange,
} from '../shared/types';

/**
 * HISTORICAL CAUSALITY. Pure and deterministic, like the rest of the timeline.
 *
 *   facts    what the PAST player physically did      (from interventions)
 *   choices  how society reacted, per the chronicle   (from revisions)
 *   fates    what became of each subject              (first matching rule)
 *   changes  future-only world edits                  (fate states + effects)
 *   chronicle  the event chain, vague in play, full at the end
 *
 * The past player's actions are facts; history choices never touch the past.
 */

const DEFAULT_YEARS = { past: 1926, future: 2026 } as const;

export const levelYears = (level: LevelDef): { past: number; future: number } => level.years ?? DEFAULT_YEARS;

/** How close (px) an item use must be to an entity to count as "inside" it. */
const TOUCH_SLACK = 8;

function usedInside(iv: Intervention, e: EntityInstance | undefined): boolean {
  if (!e) return false;
  // Intervention x/y are the player's feet; test a point at chest height.
  const px = iv.x, py = iv.y - 20;
  return px >= e.x - TOUCH_SLACK && px <= e.x + e.w + TOUCH_SLACK && py >= e.y - TOUCH_SLACK && py <= e.y + e.h + TOUCH_SLACK;
}

export function evaluateHistory(
  level: LevelDef,
  interventions: readonly Intervention[],
  revisions: Readonly<Revisions>,
  past: readonly EntityInstance[],
): HistoryState {
  const h = level.history ?? {};
  const byId = new Map(past.map((e) => [e.id, e]));

  const facts: Record<string, boolean> = {};
  for (const f of h.facts ?? []) {
    facts[f.id] = interventions.some((iv) => iv.itemId === f.item && (!f.inside || usedInside(iv, byId.get(f.inside))));
  }

  const choices: Record<string, string> = {};
  for (const v of h.variables ?? []) {
    const i = Math.min(Math.max(0, revisions[v.id] ?? 0), v.options.length - 1);
    choices[v.id] = v.options[i].id;
  }
  for (const r of level.records ?? []) choices[r.id] = String(revisions[r.id] ?? 0);

  const state: HistoryState = { facts, choices, fates: {} };
  for (const fate of h.fates ?? []) {
    const rule = fate.rules.find((r) => matches(r.when, state));
    if (rule) state.fates[fate.id] = rule.state;
  }
  return state;
}

export function matches(cond: HistoryCondition | undefined, s: HistoryState): boolean {
  if (!cond) return true;
  const anyOf = <T>(v: T | T[]) => (Array.isArray(v) ? v : [v]).map(String);
  if (cond.choice && !Object.entries(cond.choice).every(([k, v]) => anyOf(v).includes(s.choices[k]))) return false;
  if (cond.fact && !Object.entries(cond.fact).every(([k, v]) => (s.facts[k] ?? false) === v)) return false;
  if (cond.fate && !Object.entries(cond.fate).every(([k, v]) => anyOf(v).includes(s.fates[k]))) return false;
  if (cond.any && !cond.any.some((c) => matches(c, s))) return false;
  if (cond.not && matches(cond.not, s)) return false;
  return true;
}

/** Every future-only change implied by the historical state, in a stable order. */
export function historyChanges(level: LevelDef, s: HistoryState): WorldChange[] {
  const h = level.history ?? {};
  const out: WorldChange[] = [];
  for (const fate of h.fates ?? []) {
    const change = fate.states[s.fates[fate.id]];
    if (change) out.push(change);
  }
  for (const e of h.effects ?? []) if (matches(e.when, s)) out.push(e.change);
  return out;
}

/** Apply changes to the future's entity list: removals first, then additions. */
export function applyChanges(entities: EntityInstance[], changes: readonly WorldChange[]): EntityInstance[] {
  const remove = new Set(changes.flatMap((c) => c.remove ?? []));
  const kept = entities.filter((e) => !remove.has(e.id));
  const strip = ({ era: _era, ...e }: LevelEntity): EntityInstance => e;
  return [...kept, ...changes.flatMap((c) => (c.add ?? []).map(strip))];
}

export interface ChronicleLine {
  year: string;
  text: string;
}

/**
 * The chronicle of this timeline. During play (`full = false`) only entries
 * with a `vague` text are shown, as that vague text. At the end, everything.
 */
export function chronicle(level: LevelDef, s: HistoryState, full: boolean): ChronicleLine[] {
  const y = levelYears(level);
  const fill = (t: string) => t.replace(/\{past\}/g, String(y.past)).replace(/\{future\}/g, String(y.future)).replace(/\{gap\}/g, String(y.future - y.past));
  const out: ChronicleLine[] = [];
  for (const e of level.history?.chronicle ?? []) {
    if (!matches(e.when, s)) continue;
    if (full) out.push({ year: String(e.year), text: fill(e.text) });
    else if (e.vague) out.push({ year: String(e.year), text: fill(e.vague) });
  }
  return out;
}
