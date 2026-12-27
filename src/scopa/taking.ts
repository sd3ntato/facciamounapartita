import { card } from '../game/neapolitan.ts';
import type { ScopaName } from './state.ts';

export const ACE = 1;

function sums(lying: readonly number[], total: number): number[][] {
  if (total === 0) return [[]];
  return lying.flatMap((id, index) => {
    const { rank } = card(id);
    return rank > total ? [] : sums(lying.slice(index + 1), total - rank).map(others => [id, ...others]);
  });
}

export function takes(lying: readonly number[], id: number, name: ScopaName): number[][] {
  const { rank } = card(id);
  const same = lying.filter(other => card(other).rank === rank);
  if (same.length > 0) return same.map(other => [other]);
  if (name === 'asso-piglia-tutto' && rank === ACE) return lying.length === 0 ? [] : [[...lying]];
  return sums(lying, rank);
}

export function matching(options: readonly (readonly number[])[], chosen: readonly number[]): boolean {
  return options.some(option => option.length === chosen.length && option.every(id => chosen.includes(id)));
}
