export type Order = 'suit' | 'rank';

export interface Slot {
  readonly id: number;
  readonly x: number;
  readonly y: number;
}

export function ordered(held: readonly number[], weigh: (id: number) => number, arranged: readonly number[] | null): number[] {
  if (arranged === null) return [...held].sort((a, b) => weigh(a) - weigh(b) || a - b);
  return [...arranged.filter(id => held.includes(id)), ...held.filter(id => !arranged.includes(id))];
}

export function moved(ids: readonly number[], id: number, before: number | null): number[] {
  const others = ids.filter(held => held !== id);
  const at = before === null ? others.length : others.indexOf(before);
  if (at < 0) throw new Error(`card ${String(before)} is not in the hand`);
  return [...others.slice(0, at), id, ...others.slice(at)];
}

function nearest(slots: readonly Slot[], x: number, y: number): Slot | null {
  const gap = (slot: Slot): number => Math.abs(slot.y - y);
  const row = slots.reduce<Slot | null>((best, slot) => best === null || gap(slot) < gap(best) ? slot : best, null);
  return slots.filter(slot => slot.y === row?.y).reduce<Slot | null>((best, slot) => best === null || Math.abs(slot.x - x) < Math.abs(best.x - x) ? slot : best, null);
}

export function towards(ids: readonly number[], id: number, slots: readonly Slot[], x: number, y: number): number[] {
  const near = nearest(slots, x, y);
  if (near === null || near.id === id) return [...ids];
  const after = slots.some(slot => slot.id === id) ? ids.indexOf(id) < ids.indexOf(near.id) : x > near.x;
  const others = ids.filter(held => held !== id);
  return moved(ids, id, after ? others[others.indexOf(near.id) + 1] ?? null : near.id);
}
