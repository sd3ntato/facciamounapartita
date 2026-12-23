import { entry } from '../game/errors.ts';
import { card, isPlain } from '../game/french.ts';
import { spots } from '../game/spots.ts';
import type { Meld } from '../game/meld.ts';
import { BURRACO, burracoOf, extendMeld, isWild, wildOf } from './meld.ts';
import type { Play } from './moves.ts';
import { type Option, optionsOf, type Position } from './options.ts';
import { closable } from './play.ts';
import { CLEAN, DIRTY, pointsOf, total } from './score.ts';
import { meldsOf, sideOf } from './state.ts';
import type { TableView } from './table.ts';

const PROMISE = 0.3;
const HELD = 6;
const WILD_KEPT = 75;
const LAST_CARDS = 10;
const FEW_CARDS = 3;
const WILD_THROWN = 500;
const ALIKE = 8;
const NEXT_TO = 9;
const NEAR = 6;
const GIFT = 25;
const GREAT_GIFT = 90;
const LIGHTER = 0.3;

function promised(meld: Meld): number {
  const prize = wildOf(meld) === null ? CLEAN : DIRTY;
  return burracoOf(meld) === null ? prize * PROMISE * (meld.cards.length / BURRACO) ** 2 : prize;
}

function valueOf({ melds, hand }: Position, kept: number): number {
  const table = melds.reduce((sum, meld) => sum + total(meld.cards) + promised(meld), 0);
  return table + hand.reduce((sum, id) => sum + (isWild(id) ? kept : 0) - HELD, 0);
}

function best<T>(items: readonly T[], measure: (item: T) => number): T | null {
  const [first, ...others] = items.map(item => ({ item, value: measure(item) }));
  return first === undefined ? null : others.reduce((top, one) => (one.value > top.value ? one : top), first).item;
}

function improving(position: Position, kept: number): Option | null {
  const found = best(optionsOf(position), ({ after }) => valueOf(after, kept));
  return found !== null && valueOf(found.after, kept) > valueOf(position, kept) ? found : null;
}

function settled(position: Position, kept: number): Position {
  const option = improving(position, kept);
  return option === null ? position : settled(option.after, kept);
}

function emptied({ hand, melds, pot }: Position): boolean {
  if (!pot) return hand.length <= 1;
  const [last, ...others] = hand;
  return last !== undefined && others.length === 0 && !isWild(last) && closable(melds);
}

function quickest(position: Position): Option | null {
  const options = optionsOf(position);
  const speed = ({ cards }: Option): number => cards.length - cards.filter(isWild).length / 2;
  const top = Math.max(...options.map(speed));
  return best(options.filter(option => speed(option) === top), ({ after }) => valueOf(after, 0));
}

function finished(position: Position): boolean {
  return position.hand.length === 0 || (position.pot && emptied(position));
}

function rushing(position: Position): Option | null {
  let first: Option | null = null;
  let now = position;
  while (!finished(now)) {
    const option = quickest(now);
    if (option === null) return emptied(now) ? first : null;
    first ??= option;
    now = option.after;
  }
  return first;
}

function threatened({ sides, players, stock, melds, owners }: TableView, own: number): boolean {
  return stock <= LAST_CARDS || sides.some((side, index) => index !== own && side.pot && closable(meldsOf({ melds, owners }, index)) && players.some(({ cards }, seat) => sideOf(seat) === index && cards <= FEW_CARDS));
}

function useful(id: number, hand: readonly number[]): number {
  const held = card(id);
  if (!isPlain(held) || isWild(id)) return WILD_THROWN;
  return hand.reduce((sum, other) => {
    const near = card(other);
    if (other === id || !isPlain(near) || isWild(other)) return sum;
    if (near.rank === held.rank) return sum + ALIKE;
    const gap = near.suit === held.suit ? Math.abs(near.rank - held.rank) : Infinity;
    return sum + (gap === 1 ? NEXT_TO : gap === 2 ? NEAR : 0);
  }, 0);
}

function given(id: number, rivals: readonly Meld[]): number {
  return Math.max(0, ...rivals.map(meld => {
    const grown = extendMeld(meld, [id]);
    if (grown === null) return 0;
    return burracoOf(grown) !== null && burracoOf(meld) === null ? GREAT_GIFT : GIFT;
  }));
}

function thrown({ hand, barred }: Position, rivals: readonly Meld[]): number {
  const card = best(hand.filter(id => id !== barred), id => LIGHTER * pointsOf(id) - useful(id, hand) - given(id, rivals));
  if (card === null) throw new Error('the bot has nothing to discard');
  return card;
}

function drawing({ pile }: TableView, position: Position, kept: number): Play {
  const [only, ...others] = pile;
  const taken = { ...position, hand: [...position.hand, ...pile], barred: only !== undefined && others.length === 0 ? only : null };
  const after = settled(taken, kept);
  const swapping = taken.barred !== null && after.hand.includes(taken.barred) && after.hand.every(isWild);
  return { type: !swapping && valueOf(after, kept) > valueOf(settled(position, kept), kept) ? 'take' : 'draw' };
}

export function decide(table: TableView, seat: number, watching: readonly number[]): Play {
  if (table.hand === null) throw new Error('a bot cannot play without its hand');
  const own = sideOf(seat);
  const { pot } = entry(table.sides, own, 'side');
  const position: Position = { melds: meldsOf(table, own), pot, hand: table.hand, barred: table.barred };
  const kept = threatened(table, own) ? 0 : WILD_KEPT;
  if (table.phase === 'draw') return drawing(table, position, kept);
  const card = thrown(position, meldsOf(table, 1 - own));
  const option = rushing(position) ?? (emptied(position) ? null : improving(position, kept) ?? (isWild(card) ? improving(position, 0) : null));
  if (option === null) return { type: 'discard', card };
  const { meld, cards } = option;
  if (meld === null) return { type: 'lay', cards, at: entry(spots(table, [{ cards }], { own: seat, watching }), 0, 'place') };
  return { type: 'attach', meld: entry(table.owners.flatMap((owner, index) => (owner === own ? [index] : [])), meld, 'own meld'), cards };
}
