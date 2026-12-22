export type Order = 'suit' | 'rank';

export function ordered(held: readonly number[], weigh: (id: number) => number, arranged: readonly number[] | null): number[] {
  if (arranged === null) return [...held].sort((a, b) => weigh(a) - weigh(b) || a - b);
  return [...arranged.filter(id => held.includes(id)), ...held.filter(id => !arranged.includes(id))];
}

export function moved(ids: readonly number[], group: readonly number[], before: number | null): number[] {
  const others = ids.filter(held => !group.includes(held));
  const at = before === null ? others.length : others.indexOf(before);
  if (at < 0) throw new Error(`card ${String(before)} is not in the hand`);
  return [...others.slice(0, at), ...ids.filter(held => group.includes(held)), ...others.slice(at)];
}
