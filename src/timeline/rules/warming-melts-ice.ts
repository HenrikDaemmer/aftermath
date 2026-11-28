import type { TimelineRule } from '../../shared/types';

/**
 * EXAMPLE RULE (no item uses it yet). Shows the pattern for environmental
 * interactions: an item raises env.temperature in the future, and this rule
 * turns every ice entity into water once it is warm enough.
 */
export const rule: TimelineRule = {
  id: 'warming-melts-ice',
  order: 200,
  apply(draft) {
    if ((draft.env.temperature ?? 0) < 2) return;
    draft.entities = draft.entities.map((e) =>
      e.kind === 'ice' ? { ...e, id: `${e.id}>melted`, kind: 'water' } : e,
    );
  },
};
