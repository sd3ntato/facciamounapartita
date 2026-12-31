import { entry } from '../game/errors.ts';
import type { Suit } from '../game/french.ts';
import { allied, leadersOf } from '../game/pairing.ts';
import { LAST, pointsIn } from './cards.ts';
import type { Game, Side } from './state.ts';

export const TARGET = 1000;
export const BELOTE = 20;
export const HAND_POINTS = 162;
export const CAPOT = 252;

export function settle(game: Game, trump: Suit, last: number): void {
  const { players, declared, belote, bidder, quick } = game;
  if (bidder === null) throw new Error('nobody has accepted the trumps');
  const seats = players.length;
  const taken = players.map(({ won }, seat) => pointsIn(won, trump) + (seat === last ? LAST : 0));
  const sum = (points: readonly number[], seat: number): number => points.reduce((total, own, other) => total + (allied(seat, other, seats) ? own : 0), 0);
  const swept = players.every(({ won }, seat) => allied(last, seat, seats) || won.length === 0);
  const counted = players.map((_, seat) => ({
    cards: swept ? (allied(last, seat, seats) ? CAPOT : 0) : sum(taken, seat),
    melds: declared.reduce((total, meld) => total + (allied(meld.seat, seat, seats) ? meld.points : 0), 0),
    belote: belote !== null && allied(belote, seat, seats) ? BELOTE : 0,
  }));
  const worth = (seat: number): number => {
    const { cards, melds, belote: own } = entry(counted, seat, 'count');
    return cards + melds + own;
  };
  const made = worth(bidder) >= worth((bidder + 1) % seats);
  const melds = declared.reduce((total, { points }) => total + points, 0);
  const sides = counted.map((count, seat): Side => ({
    ...count,
    gain: made ? worth(seat) : count.belote + (allied(bidder, seat, seats) ? 0 : (swept ? CAPOT : HAND_POINTS) + melds),
  }));
  players.forEach((player, seat) => { player.score += entry(sides, seat, 'side').gain; });
  const scores = players.map(({ score }) => score);
  const winners = quick || Math.max(...scores) >= TARGET ? leadersOf(scores, allied) : [];
  game.outcome = { sides, made, swept, winners };
  game.phase = quick || winners.length > 0 ? 'over' : 'scored';
}
