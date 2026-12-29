import { ACE, card } from '../game/french.ts';
import type { Meld } from '../game/meld.ts';
import { allied, leadersOf } from '../game/pairing.ts';
import { meldsOf, SIDES, sideOf } from '../game/sides.ts';
import { isGrand, isPoker, JOKERS, pinnacolaOf } from './meld.ts';
import { type Count, type Game, sideAt } from './state.ts';

export const CLOSING = 100;
export const GRAND = 1500;
const PAIRS_TARGET = 1500;
const DUEL_TARGET = 1000;
const JOKER = 25;
const ACES = 15;
const HIGH = 10;
const LOW = 5;
const LOWEST_HIGH = 6;
const LOW_POKER = 40;
const HIGH_POKER = 80;
const ACE_POKER = 120;
const JOKER_POKER = 500;

export function targetOf(seats: number): number {
  return seats === SIDES ? DUEL_TARGET : PAIRS_TARGET;
}

export function pointsOf(id: number): number {
  const held = card(id);
  if (held.kind === 'joker') return JOKER;
  if (held.rank === ACE) return ACES;
  return held.rank >= LOWEST_HIGH ? HIGH : LOW;
}

export function total(ids: readonly number[]): number {
  return ids.reduce((sum, id) => sum + pointsOf(id), 0);
}

export function pokerPoints(meld: Meld): number {
  if (meld.kind === 'run' || !isPoker(meld)) return 0;
  if (meld.rank === JOKERS) return JOKER_POKER;
  if (meld.rank === ACE) return ACE_POKER;
  return meld.rank >= LOWEST_HIGH ? HIGH_POKER : LOW_POKER;
}

export function countOf(melds: readonly Meld[], hand: readonly number[], closed: boolean): Count {
  const cards = total(melds.flatMap(meld => meld.cards));
  const doubled = melds.some(meld => pinnacolaOf(meld) === 'clean') ? cards : 0;
  const pokers = melds.reduce((sum, meld) => sum + pokerPoints(meld), 0);
  const grand = melds.some(isGrand) ? GRAND : 0;
  const closing = closed ? CLOSING : 0;
  const held = total(hand);
  return { cards, doubled, pokers, grand, closing, held, points: cards + doubled + pokers + grand + closing - held };
}

export function scoresOf(game: Game): number[] {
  return game.players.map((_, seat) => sideAt(game, seat).score);
}

export function settle(game: Game, closer: number | null): void {
  const counts = game.sides.map((side, index) => {
    const hand = game.players.flatMap((player, seat) => (sideOf(seat) === index ? player.hand : []));
    const count = countOf(meldsOf(game, index), hand, closer !== null && sideOf(closer) === index);
    side.score += count.points;
    return count;
  });
  const scores = scoresOf(game);
  const grand = counts.findIndex(count => count.grand > 0);
  const reached = game.quick || Math.max(...scores) >= targetOf(scores.length);
  const leaders = reached ? leadersOf(scores, allied) : [];
  const winners = grand < 0 ? leaders : scores.flatMap((_, seat) => (sideOf(seat) === grand ? [seat] : []));
  game.draft = [];
  game.must = [];
  game.before = null;
  game.outcome = { closer, counts, winners };
  game.phase = game.quick || winners.length > 0 ? 'over' : 'scored';
}
