import { best } from '../game/best.ts';
import { ACE, plain, type Suit } from '../game/french.ts';
import { allied } from '../game/pairing.ts';
import { surety } from '../game/surety.ts';
import { bound, holderIn, JACK, LAST, PACK, pointsIn, pointsOf, strength, suitOf, tops } from './cards.ts';
import type { Play } from './moves.ts';
import { acceptable, royal } from './play.ts';
import type { TableView } from './table.ts';

const ENOUGH = 58;
const TRUMP_LENGTH = 8;
const SIDE_ACE = 11;
const BOTH = 12;
const VOID = 5;
const SPENT = 6;
const DRAWING = 7;
const LEAD = 3;
const KEPT = 0.35;

export function promise(hand: readonly number[], suit: Suit): number {
  const trumps = hand.filter(id => suitOf(id) === suit);
  const aces = hand.filter(id => plain(id).rank === ACE && suitOf(id) !== suit).length;
  const voids = trumps.length < 3 ? 0 : 4 - new Set(hand.map(suitOf)).size;
  return pointsIn(trumps, suit) + trumps.length * TRUMP_LENGTH + aces * SIDE_ACE + voids * VOID + (trumps.filter(id => royal(id, suit)).length === 2 ? BOTH : 0);
}

function calling(table: TableView, hand: readonly number[]): Play {
  const { turned, players } = table;
  const suits = acceptable(table, players.length);
  const own = [...hand, turned];
  const suit = best(suits, option => promise(own, option));
  return suit === null || promise(own, suit) < ENOUGH ? { type: 'pass' } : { type: 'accept', suit };
}

function laying(table: TableView, hand: readonly number[], seat: number): number {
  const { trick, trump, bidder, players } = table;
  if (trump === null || bidder === null) throw new Error('a bot cannot play without the trumps');
  const seats = players.length;
  const held = holderIn(trick, trump);
  const [first] = trick;
  const lying = pointsIn(trick.map(({ card }) => card), trump) + (hand.length === 1 ? LAST : 0);
  const safe = surety(table, hand, seat, { bond: allied, deck: PACK, trump, suitOf, tops: (challenger, other) => tops(challenger, other, trump) });
  const drawing = first === undefined && allied(bidder, seat, seats) && PACK.some(id => suitOf(id) === trump && !hand.includes(id) && !table.gone.includes(id));
  const weigh = (id: number): number => {
    const suit = suitOf(id);
    const leads = held === null || tops(id, held.card, trump);
    const winning = leads ? id : held.card;
    const ours = leads || allied(seat, held.seat, seats);
    const chance = ours ? safe(winning, first === undefined ? suit : suitOf(first.card)) : 0;
    const spent = suit === trump && first !== undefined && suitOf(first.card) !== trump ? SPENT : 0;
    const drawn = drawing && suit === trump && (plain(id).rank === JACK || chance > 0.6) ? DRAWING : 0;
    const kept = leads ? 0 : KEPT * strength(id, trump);
    return (2 * chance - 1) * (lying + pointsOf(id, trump)) + chance * LEAD + drawn - spent - kept;
  };
  const options = [...bound({ hand, trick, trump, seat, seats }).cards].sort((one, other) => strength(one, trump) - strength(other, trump));
  const chosen = best(options, weigh);
  if (chosen === null) throw new Error('a bot cannot play without its hand');
  return chosen;
}

export function decide(table: TableView, seat: number): Play {
  const { hand, phase } = table;
  if (hand === null) throw new Error('a bot cannot play without its hand');
  return phase === 'accept' ? calling(table, hand) : { type: 'throw', card: laying(table, hand, seat) };
}
