import { ACE, card, HIGH_ACE } from '../game/french.ts';

const JACK = 11;
const FACE = 10;
const HIGH_ACE_POINTS = 11;
const JOKER_PENALTY = 25;

export function rankPoints(rank: number): number {
  if (rank === ACE || rank === HIGH_ACE) return HIGH_ACE_POINTS;
  return rank >= JACK ? FACE : rank;
}

export function runPoints(position: number): number {
  return position === ACE ? ACE : rankPoints(position);
}

export function penalty(ids: readonly number[]): number {
  return ids.reduce((total, id) => {
    const held = card(id);
    return total + (held.kind === 'joker' ? JOKER_PENALTY : rankPoints(held.rank));
  }, 0);
}
