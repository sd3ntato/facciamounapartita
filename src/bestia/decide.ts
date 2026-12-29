import { beats, strength } from '../briscola/cards.ts';
import { best } from '../game/best.ts';
import { card, DECK, type Suit } from '../game/neapolitan.ts';
import type { Play } from './moves.ts';
import { allowed, takerIn } from './play.ts';
import { HAND, owedOn, shareOf } from './stakes.ts';
import type { TableView } from './table.ts';

const IDS = DECK.map(({ id }) => id);
const FOLLOWED = 0.35;
const EVEN_TRICKS = HAND;

function winning(id: number, trump: Suit, rivals: number): number {
  const hidden = IDS.length;
  const higher = IDS.filter(other => beats(other, id, trump));
  const same = higher.filter(other => card(other).suit === card(id).suit).length;
  const cutting = higher.length - same;
  const held = HAND / hidden;
  const beaten = 1 - (1 - held) ** (same + FOLLOWED * cutting);
  return (1 - beaten) ** rivals;
}

export function promise(hand: readonly number[], trump: Suit, rivals: number, pot: number): number {
  const chances = hand.map(id => winning(id, trump, rivals));
  const taken = chances.reduce((sum, chance) => sum + chance, 0);
  const none = chances.reduce((left, chance) => left * (1 - chance), 1);
  return shareOf(pot) * taken - owedOn(pot) * none;
}

function blind(rivals: number, pot: number): number {
  const seats = rivals + 1;
  return shareOf(pot) * (EVEN_TRICKS / seats) - owedOn(pot) * (rivals / seats) ** HAND;
}

function thrown(table: TableView, hand: readonly number[]): number {
  const { trick, trump } = table;
  const { suit } = card(trump);
  const held = takerIn(table);
  const options = [...allowed({ hand, trick, trump })].sort((one, other) => Number(card(one).suit === suit) - Number(card(other).suit === suit) || strength(one) - strength(other));
  const beating = held === null ? [] : options.filter(id => beats(id, held.card, suit));
  const rivals = table.players.filter(({ standing }) => standing === 'in').length - trick.length - 1;
  const leading = held === null ? best(options, id => winning(id, suit, rivals)) : rivals === 0 ? beating[0] : beating.at(-1);
  const chosen = leading ?? options[0];
  if (chosen === undefined) throw new Error('a bot cannot play without its hand');
  return chosen;
}

export function decide(table: TableView): Play {
  const { phase, hand, players, pot, trump } = table;
  if (hand === null) throw new Error('a bot cannot play without its hand');
  const joined = players.filter(({ standing }) => standing === 'in').length;
  if (phase === 'speak') {
    return { type: promise(hand, card(trump).suit, players.length - 1, pot) > 0 ? 'enter' : 'pass' };
  }
  if (phase === 'offer') return { type: joined === 0 || blind(joined, pot) > 0 ? 'change' : 'pass' };
  return { type: 'throw', card: thrown(table, hand) };
}
