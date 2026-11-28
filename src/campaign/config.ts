import type { ItemId } from '../shared/types';

/**
 * The past player's starting inventory for a fresh campaign. One entry = one
 * single-use item. Aim for ~10 once more items exist. Every id must have a
 * matching file in src/items/defs/.
 */
export const STARTING_INVENTORY: ItemId[] = ['seed', 'wooden-planks', 'stone-blocks'];

export const STORAGE_KEY = 'aftermath.campaign.v1';
