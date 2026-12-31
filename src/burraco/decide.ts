import { best } from '../game/best.ts';
import { entry, Stranded } from '../game/errors.ts';
import { isWild } from '../game/french.ts';
import { improving, settled } from '../game/greedy.ts';
import { closeness } from '../game/rows.ts';
import { meldsOf, placeAmong } from '../game/sides.ts';
import { spots } from '../game/spots.ts';
import type { Meld } from '../game/meld.ts';
import { BURRACO, burracoOf, extendMeld, wildOf } from './meld.ts';
import type { Play } from './moves.ts';
import { type Option, optionsOf, type Position } from './options.ts';
import { closable } from './play.ts';
import { CLEAN, DIRTY, pointsOf, total } from './score.ts';
import { teamOf } from './state.ts';
import type { TableView } from './table.ts';

const PROMISE = 0.3;
const HELD = 6;
const WILD_KEPT = 75;
const LAST_CARDS = 10;
const FEW_CARDS = 3;
const WILD_THROWN = 500;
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

function threatened(table: TableView, own: number): boolean {
  const { sides, players, stock, melds, owners } = table;
  return stock <= LAST_CARDS || sides.some((side, index) => index !== own && side.pot && closable(meldsOf({ melds, owners }, index)) && players.some(({ cards }, seat) => teamOf(table, seat) === index && cards <= FEW_CARDS));
}

function useful(id: number, hand: readonly number[]): number {
  return isWild(id) ? WILD_THROWN : closeness(id, hand, isWild);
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
  if (card === null) throw new Stranded('the bot has nothing to discard');
  return card;
}

function drawing({ pile }: TableView, position: Position, value: (position: Position) => number): Play {
  const [only, ...others] = pile;
  const taken: Position = { ...position, hand: [...position.hand, ...pile], barred: only !== undefined && others.length === 0 ? only : null };
  const after = settled(taken, optionsOf, value);
  const swapping = taken.barred !== null && after.hand.includes(taken.barred) && after.hand.every(isWild);
  return { type: !swapping && value(after) > value(settled(position, optionsOf, value)) ? 'take' : 'draw' };
}

export function decide(table: TableView, seat: number, watching: readonly number[]): Play {
  if (table.hand === null) throw new Error('a bot cannot play without its hand');
  const own = teamOf(table, seat);
  const { pot } = entry(table.sides, own, 'side');
  const position: Position = { melds: meldsOf(table, own), pot, hand: table.hand, barred: table.barred };
  const kept = threatened(table, own) ? 0 : WILD_KEPT;
  const value = (now: Position): number => valueOf(now, kept);
  if (table.phase === 'draw') return drawing(table, position, value);
  const card = thrown(position, table.melds.filter((_, index) => table.owners[index] !== own));
  const option = rushing(position) ?? (emptied(position) ? null : improving(position, optionsOf, value) ?? (isWild(card) ? improving(position, optionsOf, now => valueOf(now, 0)) : null));
  if (option === null) return { type: 'discard', card };
  const { meld, cards } = option;
  if (meld === null) return { type: 'lay', cards, at: entry(spots(table, [{ cards }], { own: seat, watching }), 0, 'place') };
  return { type: 'attach', meld: placeAmong(table.owners, own, meld), cards };
}
