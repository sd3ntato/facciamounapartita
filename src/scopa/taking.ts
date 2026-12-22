import { card } from '../game/neapolitan.ts';

function sums(lying: readonly number[], total: number): number[][] {
  if (total === 0) return [[]];
  return lying.flatMap((id, index) => {
    const { rank } = card(id);
    return rank > total ? [] : sums(lying.slice(index + 1), total - rank).map(others => [id, ...others]);
  });
}

export function takes(lying: readonly number[], id: number): number[][] {
  const { rank } = card(id);
  const same = lying.filter(other => card(other).rank === rank);
  return same.length > 0 ? same.map(other => [other]) : sums(lying, rank);
}

export function matching(options: readonly (readonly number[])[], chosen: readonly number[]): boolean {
  return options.some(option => option.length === chosen.length && option.every(id => chosen.includes(id)));
}
