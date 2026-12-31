import { card } from '../game/neapolitan.ts';
import type { ScopaName } from './state.ts';

export const ACE = 1;
export const FIFTEEN = 15;
export const MATTA = 16;

export interface Lying {
  readonly lying: readonly number[];
  readonly matta: readonly number[];
}

export function valuesOf(id: number, matta: readonly number[]): readonly number[] {
  return id === MATTA && matta.length > 0 ? matta : [card(id).rank];
}

export function valueOf(id: number, matta: readonly number[]): number {
  return Math.max(...valuesOf(id, matta));
}

function sums(lying: readonly number[], total: number, value: (id: number) => number): number[][] {
  if (total === 0) return [[]];
  return lying.flatMap((id, index) => (value(id) > total ? [] : sums(lying.slice(index + 1), total - value(id), value).map(others => [id, ...others])));
}

export function matching(options: readonly (readonly number[])[], chosen: readonly number[]): boolean {
  return options.some(option => option.length === chosen.length && option.every(id => chosen.includes(id)));
}

function freely({ lying, matta }: Lying, id: number): number[][] {
  const value = (other: number): number => valueOf(other, matta);
  const grabbed = lying.length > 0 && lying.every(other => value(other) !== ACE) ? [[...lying]] : [];
  const found = valuesOf(id, matta).flatMap(own => [...sums(lying, own, value), ...sums(lying, FIFTEEN - own, value), ...(own === ACE ? grabbed : [])]);
  return found.filter((option, index) => !matching(found.slice(0, index), option));
}

export function takes(table: Lying, id: number, name: ScopaName): number[][] {
  if (name === 'cirulla') return freely(table, id);
  const { lying } = table;
  const { rank } = card(id);
  if (name === 'scopa-a-15') return sums(lying, FIFTEEN - rank, other => card(other).rank);
  const same = lying.filter(other => card(other).rank === rank);
  if (same.length > 0) return same.map(other => [other]);
  if (name === 'asso-piglia-tutto' && rank === ACE) return lying.length === 0 ? [] : [[...lying]];
  return sums(lying, rank, other => card(other).rank);
}
