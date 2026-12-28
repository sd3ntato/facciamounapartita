import { best } from '../game/best.ts';
import { card } from '../game/neapolitan.ts';
import { prime } from '../scopa/score.ts';

const COUNTED = 3;
const PER_CARD = 100;

export function pointsOf(group: readonly number[]): number {
  return group.reduce((sum, id) => sum + prime(id), 0);
}

export function worthOf(group: readonly number[]): number {
  return group.length * PER_CARD + pointsOf(group);
}

export function pointOf(cards: readonly number[]): number[] {
  const groups = cards.map(id => cards.filter(other => card(other).suit === card(id).suit).sort((one, other) => prime(other) - prime(one)).slice(0, COUNTED));
  const found = best(groups, worthOf);
  if (found === null) throw new Error('there is no point without cards');
  return found;
}
