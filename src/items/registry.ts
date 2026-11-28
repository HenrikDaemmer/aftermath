import type { ContentModule, EntityKindDef, ItemDef, ItemId } from '../shared/types';

/**
 * Auto-registration: every file in ./defs and ./kinds that exports `item`
 * and/or `kinds` is picked up. Adding an item = adding ONE file. No registry
 * edits, so two people adding items at the same time never conflict.
 */
const modules = import.meta.glob<ContentModule>(['./defs/*.ts', './kinds/*.ts'], { eager: true });

export interface Registry {
  items: Map<ItemId, ItemDef>;
  kinds: Map<string, EntityKindDef>;
}

export function buildRegistry(mods: Record<string, ContentModule> = modules): Registry {
  const items = new Map<ItemId, ItemDef>();
  const kinds = new Map<string, EntityKindDef>();
  for (const [path, mod] of Object.entries(mods)) {
    if (mod.item) {
      if (items.has(mod.item.id)) throw new Error(`Duplicate item id "${mod.item.id}" in ${path}`);
      items.set(mod.item.id, mod.item);
    }
    for (const k of mod.kinds ?? []) {
      if (kinds.has(k.kind)) throw new Error(`Duplicate entity kind "${k.kind}" in ${path}`);
      kinds.set(k.kind, k);
    }
  }
  return { items, kinds };
}

export const registry = buildRegistry();

export function getItem(id: ItemId): ItemDef {
  const item = registry.items.get(id);
  if (!item) throw new Error(`Unknown item "${id}". Add a file in src/items/defs/.`);
  return item;
}
