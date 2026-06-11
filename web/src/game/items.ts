import type { PlayerState } from './combat';
import { distance } from './combat';

export type ItemId = 'mana_potion';

export interface BagSlot {
  itemId: ItemId;
  count: number;
}

export interface MapDrop {
  id: number;
  itemId: ItemId;
  x: number;
  z: number;
}

export const ITEMS: Record<
  ItemId,
  { name: string; icon: string; mpRestore: number; description: string }
> = {
  mana_potion: {
    name: 'Mana Potion',
    icon: '/items/mana-potion.svg',
    mpRestore: 30,
    description: 'Restores 30 MP',
  },
};

export const PICKUP_RADIUS = 2.2;
export const MAX_MAP_DROPS = 8;
export const DROP_RESPAWN_INTERVAL = 35;

export function createBag(): BagSlot[] {
  return [];
}

export function getItemCount(bag: BagSlot[], itemId: ItemId): number {
  return bag.find((s) => s.itemId === itemId)?.count ?? 0;
}

export function addToBag(bag: BagSlot[], itemId: ItemId, amount = 1): BagSlot[] {
  const next = bag.map((s) => ({ ...s }));
  const slot = next.find((s) => s.itemId === itemId);
  if (slot) slot.count += amount;
  else next.push({ itemId, count: amount });
  return next;
}

export function removeFromBag(bag: BagSlot[], itemId: ItemId, amount = 1): BagSlot[] {
  return bag
    .map((s) => (s.itemId === itemId ? { ...s, count: s.count - amount } : { ...s }))
    .filter((s) => s.count > 0);
}

export function useManaPotion(
  player: PlayerState,
  bag: BagSlot[],
): { ok: boolean; bag: BagSlot[]; restored: number; msg?: string } {
  const count = getItemCount(bag, 'mana_potion');
  if (count <= 0) return { ok: false, bag, restored: 0, msg: 'No Mana Potions in bag' };

  if (player.mp >= player.mpMax) {
    return { ok: false, bag, restored: 0, msg: 'MP is already full' };
  }

  const restored = Math.min(ITEMS.mana_potion.mpRestore, player.mpMax - player.mp);
  player.mp += restored;
  return {
    ok: true,
    bag: removeFromBag(bag, 'mana_potion', 1),
    restored,
  };
}

export function createMapDrops(existing: MapDrop[], startId: number, count: number): MapDrop[] {
  const drops = [...existing];
  let id = startId;
  const occupied = (x: number, z: number) =>
    drops.some((d) => distance(x, z, d.x, d.z) < 3);

  let attempts = 0;
  while (drops.length < count && attempts < 80) {
    attempts += 1;
    const x = (Math.random() - 0.5) * 36;
    const z = (Math.random() - 0.5) * 36;
    if (Math.hypot(x, z) < 4) continue;
    if (occupied(x, z)) continue;
    drops.push({ id: ++id, itemId: 'mana_potion', x, z });
  }
  return drops;
}

export function spawnRandomDrop(drops: MapDrop[], nextId: number): { drops: MapDrop[]; id: number } {
  if (drops.length >= MAX_MAP_DROPS) return { drops, id: nextId };

  let id = nextId;
  for (let i = 0; i < 20; i++) {
    const x = (Math.random() - 0.5) * 36;
    const z = (Math.random() - 0.5) * 36;
    if (Math.hypot(x, z) < 4) continue;
    if (drops.some((d) => distance(x, z, d.x, d.z) < 3)) continue;
    return {
      drops: [...drops, { id: ++id, itemId: 'mana_potion', x, z }],
      id,
    };
  }
  return { drops, id: nextId };
}

export function tryPickupDrop(
  player: PlayerState,
  bag: BagSlot[],
  drops: MapDrop[],
): { bag: BagSlot[]; drops: MapDrop[]; picked: ItemId | null } {
  let nextBag = bag;
  let picked: ItemId | null = null;
  const remaining: MapDrop[] = [];

  for (const drop of drops) {
    if (!picked && distance(player.x, player.z, drop.x, drop.z) <= PICKUP_RADIUS) {
      nextBag = addToBag(nextBag, drop.itemId, 1);
      picked = drop.itemId;
    } else {
      remaining.push(drop);
    }
  }

  return { bag: nextBag, drops: remaining, picked };
}
