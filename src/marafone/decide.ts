import { best } from '../game/best.ts';
import { card, DECK, type Suit, SUITS } from '../game/neapolitan.ts';
import { allied } from '../game/pairing.ts';
import { rivalsAfter } from '../game/trick.ts';
import { beats, playable, strength, thirds, thirdsIn, WHOLE } from '../tressette/cards.ts';
import { ledIn } from '../tressette/play.ts';
import type { Play } from './moves.ts';
import { CRICCA, hasCricca, holderIn, tops } from './play.ts';
import type { TableView } from './table.ts';

const IDS = DECK.map(({ id }) => id);
const ACE_STRENGTH = 7;
const KEPT = [0.6, 1.1, 1.6] as const;
const TRUMP_KEPT = 0.9;
const OBEYED = 4;
const RETURNED = 1.5;
const LENGTH = 0.25;
const LEAD = 0.3;

function suited(ids: readonly number[], suit: Suit): number[] {
  return ids.filter(id => card(id).suit === suit);
}

function trumpWorth(hand: readonly number[], suit: Suit): number {
  const own = suited(hand, suit);
  return own.length * WHOLE + own.reduce((sum, id) => sum + strength(id) / ACE_STRENGTH, 0) + (hasCricca(hand, suit) ? CRICCA * WHOLE : 0);
}

function safety(table: TableView, hand: readonly number[], trump: Suit, seat: number): (winning: number, led: Suit) => number {
  const seen = new Set([...hand, ...table.gone, ...table.trick.map(({ card: id }) => id)]);
  const hidden = IDS.filter(id => !seen.has(id));
  const rivals = rivalsAfter(table.trick, seat, table.players.length, allied);
  const cards = table.players[(table.turn + 1) % table.players.length]?.cards ?? 0;
  const missing = hidden.length === 0 ? 0 : 1 - Math.min(1, cards / hidden.length);
  const none = (ids: readonly number[]): number => (ids.length === 0 ? 1 : missing ** ids.length);
  return (winning, led) => {
    const following = suited(hidden, led);
    const { suit } = card(winning);
    const higher = none(following.filter(id => beats(id, winning)));
    const trumps = suited(hidden, trump).filter(id => tops(id, winning, trump));
    const cut = led === trump ? 0 : none(following) * (1 - none(trumps));
    return ((suit === led ? higher : 1) * (1 - cut)) ** rivals;
  };
}

export function chosen(table: TableView, seat: number): number {
  const { hand, trick, trump, asked, word } = table;
  if (hand === null || trump === null) throw new Error('a bot cannot play without its hand and the trumps');
  const seats = table.players.length;
  const held = holderIn(trick, trump);
  const led = ledIn(trick);
  const lying = thirdsIn(trick.map(({ card: id }) => id)) + (hand.length === 1 ? WHOLE : 0);
  const safe = safety(table, hand, trump, seat);
  const options = playable(hand, led).sort((one, other) => strength(one) - strength(other));
  const highest = options.at(-1);
  const calling = asked !== null && asked.seat !== seat && allied(asked.seat, seat, seats);
  const called = calling && word === 'busso' && led !== null;
  const weigh = (id: number): number => {
    const { suit } = card(id);
    const leads = held === null || tops(id, held.card, trump);
    const winning = leads ? id : held.card;
    const ours = leads || allied(seat, held.seat, seats);
    const chance = ours ? safe(winning, led === null ? suit : card(led).suit) : 0;
    const kept = KEPT[strength(id) - ACE_STRENGTH] ?? 0;
    const spent = suit === trump && led !== null && card(led).suit !== trump ? TRUMP_KEPT : 0;
    const obeyed = called && id === highest && suit === card(led).suit ? OBEYED : 0;
    const back = led === null && calling && asked.suit === suit ? RETURNED : 0;
    const long = led === null ? LENGTH * suited(hand, suit).length : 0;
    return (2 * chance - 1) * (lying + thirds(id)) + chance * LEAD - kept - spent + obeyed + back + long;
  };
  const found = best(options, weigh);
  if (found === null) throw new Error('a bot cannot play without its hand');
  return found;
}

export function spoken(table: TableView, id: number): Play {
  const { hand, trick } = table;
  if (hand === null || trick.length > 0) return { type: 'throw', card: id };
  const others = suited(hand, card(id).suit).filter(other => other !== id);
  if (others.length === 0) return { type: 'lead', card: id, word: 'volo' };
  if (strength(id) >= ACE_STRENGTH) return { type: 'throw', card: id };
  return { type: 'lead', card: id, word: others.some(other => strength(other) >= ACE_STRENGTH) ? 'busso' : 'striscio' };
}

export function decide(table: TableView, seat: number): Play {
  const { phase, hand } = table;
  if (phase === 'name' && hand !== null) return { type: 'name', suit: best(SUITS, suit => trumpWorth(hand, suit)) ?? 0 };
  return spoken(table, chosen(table, seat));
}
