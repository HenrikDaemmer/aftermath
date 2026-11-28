import type { TimelineRule } from '../shared/types';

/**
 * Auto-registration: every file in ./rules that exports `rule` is applied to
 * the future, sorted by `order`. Add interactions (beavers + vegetation -> dam,
 * factory -> warming -> ice melts) as new files there.
 */
const modules = import.meta.glob<{ rule?: TimelineRule }>('./rules/*.ts', { eager: true });

export const rules: TimelineRule[] = Object.values(modules)
  .flatMap((m) => (m.rule ? [m.rule] : []))
  .sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.id.localeCompare(b.id));
