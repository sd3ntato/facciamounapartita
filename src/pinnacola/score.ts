import { ACE, card, isPinella } from '../game/french.ts';
import type { Meld } from '../game/meld.ts';
import { allied, leadersOf } from '../game/pairing.ts';
import { meldsOf, SIDES, sideOf } from '../game/sides.ts';
import { isGrand, isPoker, JOKERS, longRunOf } from './meld.ts';
import { type Count, type Game, sideAt } from './state.ts';
import { TARGET, type Variant } from './variant.ts';

export const CLOSING = 100;
export const IN_ONE_GO = 200;
export const GRAND = 1500;
const JOKER = 25;
const PINELLA_POINTS = 20;
const ACES = 15;
const HIGH = 10;
const LOW = 5;
const LOW_POKER = 40;
const HIGH_POKER = 80;
const ACE_POKER = 120;
const JOKER_POKER = 500;

export function targetOf({ duelTarget }: Variant, seats: number): number {
  return seats === SIDES ? duelTarget : TARGET;
}

export function pointsOf({ lowestHigh }: Variant, id: number): number {
  const held = card(id);
  if (held.kind === 'joker') return isPinella(id) ? PINELLA_POINTS : JOKER;
  if (held.rank === ACE) return ACES;
  return held.rank >= lowestHigh ? HIGH : LOW;
}

export function total(variant: Variant, ids: readonly number[]): number {
  return ids.reduce((sum, id) => sum + pointsOf(variant, id), 0);
}

function pokerPoints(variant: Variant, meld: Meld): number {
  if (meld.kind === 'run' || !isPoker(meld)) return 0;
  if (variant.pokersByCards) return total(variant, meld.cards);
  if (meld.rank === JOKERS) return JOKER_POKER;
  if (meld.rank === ACE) return ACE_POKER;
  return meld.rank >= variant.lowestHigh ? HIGH_POKER : LOW_POKER;
}

function doubledBy(variant: Variant, melds: readonly Meld[]): number {
  const clean = melds.filter(meld => longRunOf(variant, meld) === 'clean');
  if (clean.length === 0) return 0;
  return total(variant, (variant.doubles === 'clean' ? clean : melds).flatMap(({ cards }) => cards));
}

export function countOf(variant: Variant, melds: readonly Meld[], hand: readonly number[], closing: number, closed: boolean): Count {
  const cards = total(variant, melds.flatMap(meld => meld.cards));
  const doubled = doubledBy(variant, melds);
  const pokers = melds.reduce((sum, meld) => sum + pokerPoints(variant, meld), 0);
  const grand = melds.some(meld => isGrand(variant, meld)) ? GRAND : 0;
  const unlaid = closed && melds.length === 0 ? variant.nothingLaid : null;
  const held = unlaid === null ? total(variant, hand) : 0;
  return { cards, doubled, pokers, grand, closing, held, unlaid: unlaid ?? 0, points: cards + doubled + pokers + grand + closing - held - (unlaid ?? 0) };
}

export function scoresOf(game: Game): number[] {
  return game.players.map((_, seat) => sideAt(game, seat).score);
}

export function settle(variant: Variant, game: Game, closer: number | null, reward: number): void {
  const counts = game.sides.map((side, index) => {
    const hand = game.players.flatMap((player, seat) => (sideOf(seat) === index ? player.hand : []));
    const count = countOf(variant, meldsOf(game, index), hand, closer !== null && sideOf(closer) === index ? reward : 0, closer !== null);
    side.score += count.points;
    return count;
  });
  const scores = scoresOf(game);
  const grand = counts.findIndex(count => count.grand > 0);
  const reached = game.quick || Math.max(...scores) >= targetOf(variant, scores.length);
  const leaders = reached ? leadersOf(scores, allied) : [];
  const winners = grand < 0 ? leaders : scores.flatMap((_, seat) => (sideOf(seat) === grand ? [seat] : []));
  game.draft = [];
  game.must = [];
  game.before = null;
  game.outcome = { closer, counts, winners };
  game.phase = game.quick || winners.length > 0 ? 'over' : 'scored';
}
