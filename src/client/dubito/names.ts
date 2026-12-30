import { entry } from '../../game/errors.ts';

const NAMES = [['asso', 'assi'], ['due'], ['tre'], ['quattro'], ['cinque'], ['sei'], ['sette'], ['otto'], ['nove'], ['dieci'], ['fante', 'fanti'], ['donna', 'donne'], ['re']] as const;

export function rankName(rank: number, count: number): string {
  const [one, many = one] = entry(NAMES, rank - 1, 'rank');
  return count === 1 ? one : many;
}

export function claimed(rank: number, count: number): string {
  return `${String(count)} ${rankName(rank, count)}`;
}
