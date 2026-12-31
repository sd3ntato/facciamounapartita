import { alike as same } from '../game/advice.ts';
import { best } from '../game/best.ts';
import { entry, Stranded } from '../game/errors.ts';
import { isWild } from '../game/french.ts';
import { improving, settled } from '../game/greedy.ts';
import type { Draft } from '../game/laid.ts';
import type { SetMeld } from '../game/meld.ts';
import { meldsOf, placeAmong, sideOf } from '../game/sides.ts';
import { spots } from '../game/spots.ts';
import { claimed, type Heap } from './claim.ts';
import { CANASTA, canastaOf, makeMeld, rankOf, THREE, wildsIn } from './meld.ts';
import type { Play } from './moves.ts';
import { alike, type Option, optionsOf, type Position } from './options.ts';
import { closable, stuck } from './play.ts';
import { MIXED, NATURAL, openingAt, pointsOf, total } from './score.ts';
import type { TableView } from './table.ts';

type Value = (position: Position) => number;
type Groups = readonly (readonly number[])[];

const PROMISE = 0.4;
const HELD = 7;
const WILD_KEPT = 55;
const LAST_CARDS = 10;
const FEW_CARDS = 3;
const WILD_THROWN = 400;
const PAIRED = 14;
const LIGHTER = 0.3;
const GIFT = 30;
const PILED = 8;
const STOPPING = 3;
const BIG_PILE = 6;

function promised(meld: SetMeld): number {
  const kind = canastaOf(meld);
  if (kind !== null) return kind === 'natural' ? NATURAL : MIXED;
  return (meld.cards.some(isWild) ? MIXED : NATURAL) * PROMISE * (meld.cards.length / CANASTA) ** 2;
}

function valueOf({ melds, hand }: Position, kept: number): number {
  return melds.reduce((sum, meld) => sum + total(meld.cards) + promised(meld), 0) + hand.reduce((sum, id) => sum + (isWild(id) ? kept : 0) - HELD, 0);
}

function threatened({ stock, players, melds, owners }: TableView, own: number): boolean {
  return stock <= LAST_CARDS || (closable(meldsOf({ melds, owners }, 1 - own), players.length) && players.some(({ cards }, seat) => sideOf(seat) !== own && cards <= FEW_CARDS));
}

function finishing(position: Position): Option | null {
  let first: Option | null = null;
  let now = position;
  while (now.hand.length > 1) {
    const options = optionsOf(now);
    const most = Math.max(...options.map(({ cards }) => cards.length));
    const option = best(options.filter(({ cards }) => cards.length === most), ({ after }) => valueOf(after, 0));
    if (option === null) return null;
    first ??= option;
    now = option.after;
  }
  return closable(now.melds, now.seats) ? first : null;
}

export function openers(hand: readonly number[], needed: number, seats: number): Groups | null {
  const pairs = [...alike(hand)].filter(ids => rankOf(ids[0] ?? 0) !== THREE).sort((one, other) => total(other) - total(one));
  const wilds = wildsIn(hand);
  const groups: number[][] = pairs.filter(ids => makeMeld(ids) !== null);
  for (const ids of pairs.filter(pair => makeMeld(pair) === null)) {
    if (total(groups.flat()) >= needed) break;
    const wild = wilds.shift();
    if (wild !== undefined) groups.push([...ids, wild]);
  }
  for (const group of groups) {
    const wild = total(groups.flat()) >= needed ? undefined : wilds.shift();
    if (wild !== undefined) group.push(wild);
  }
  const used = groups.flat();
  const melds = groups.map(cards => makeMeld(cards)).filter(meld => meld !== null);
  return total(used) >= needed && stuck(hand.filter(id => !used.includes(id)), melds, seats) === null ? groups : null;
}

function rivalled(id: number, rivals: readonly SetMeld[]): boolean {
  return rivals.some(({ rank }) => rank === rankOf(id));
}

function thrown(table: TableView, hand: readonly number[], own: number): number {
  const rivals = meldsOf(table, 1 - own);
  const card = best(hand, id => {
    const rank = rankOf(id);
    if (isWild(id)) return -WILD_THROWN;
    if (rank === THREE) return table.pile >= BIG_PILE ? GIFT : STOPPING;
    const alikes = hand.filter(other => rankOf(other) === rank).length - 1;
    return LIGHTER * pointsOf(id) - PAIRED * alikes - (rivalled(id, rivals) ? GIFT + PILED * table.pile : 0);
  });
  if (card === null) throw new Stranded('the bot has nothing to discard');
  return card;
}

export function placed(table: TableView, groups: Groups, seat: number, watching: readonly number[]): Draft[] {
  const places = spots(table, groups.map(cards => ({ cards })), { own: seat, watching });
  return groups.map((cards, key) => ({ key, cards, at: entry(places, key, 'place') }));
}

function staged(draft: readonly Draft[], groups: Groups): boolean {
  return draft.length === groups.length && groups.every(cards => draft.some(group => same(group, { cards })));
}

function reaching(table: TableView, hand: readonly number[], seat: number, value: Value): Groups | null {
  const own = sideOf(seat);
  const melds = meldsOf(table, own);
  const heap: Heap = { top: table.discard, frozen: table.frozen, melds, hand, draft: [] };
  const claim = claimed(heap);
  const seats = table.players.length;
  if (claim === null || table.discard === null) return null;
  const rest = hand.filter(id => !claim.cards.includes(id));
  if (melds.length === 0) {
    const naturals = hand.filter(id => rankOf(id) === claim.made.rank);
    const others = hand.filter(id => !naturals.includes(id));
    const missing = openingAt(entry(table.sides, own, 'side').score) - total([...naturals, table.discard]);
    const more = missing <= 0 ? [] : openers(others, missing, seats);
    return more === null || stuck([...others.filter(id => !more.flat().includes(id)), ...Array.from({ length: table.pile - 1 }, () => 0)], [claim.made], seats) !== null ? null : [naturals, ...more];
  }
  const grown = claim.onto === null ? [...melds, claim.made] : melds.map(meld => (meld === claim.onto ? claim.made : meld));
  if (rest.length + table.pile - 1 <= 1 && !closable(grown, seats)) return null;
  const now: Position = { seats, melds, hand };
  const next: Position = { seats, melds: grown, hand: rest };
  return value(settled(next, optionsOf, value)) + HELD * (table.pile - 1) >= value(settled(now, optionsOf, value)) || table.stock === 0 ? [] : null;
}

export function decide(table: TableView, seat: number, watching: readonly number[]): Play {
  const { hand } = table;
  if (hand === null) throw new Error('a bot cannot play without its hand');
  const own = sideOf(seat);
  const position: Position = { seats: table.players.length, melds: meldsOf(table, own), hand };
  const kept = threatened(table, own) ? 0 : WILD_KEPT;
  const value: Value = now => valueOf(now, kept);
  if (table.phase === 'draw') {
    const groups = reaching(table, hand, seat, value);
    if (groups === null) return { type: 'draw' };
    return staged(table.draft, groups) ? { type: 'take' } : { type: 'stage', groups: placed(table, groups, seat, watching), live: false };
  }
  if (position.melds.length === 0) {
    const groups = openers(hand, openingAt(entry(table.sides, own, 'side').score), position.seats);
    return groups === null ? { type: 'discard', card: thrown(table, hand, own) } : { type: 'lay', groups: placed(table, groups, seat, watching) };
  }
  const option = finishing(position) ?? improving(position, optionsOf, value);
  if (option === null) return { type: 'discard', card: thrown(table, hand, own) };
  if (option.meld === null) return { type: 'lay', groups: placed(table, [option.cards], seat, watching) };
  return { type: 'attach', meld: placeAmong(table.owners, own, option.meld), cards: option.cards };
}
