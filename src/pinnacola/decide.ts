import { best } from '../game/best.ts';
import { entry, Stranded } from '../game/errors.ts';
import { isJoker } from '../game/french.ts';
import { improving, settled } from '../game/greedy.ts';
import type { Meld } from '../game/meld.ts';
import { closeness } from '../game/rows.ts';
import { sideOf } from '../game/sides.ts';
import { spots } from '../game/spots.ts';
import { extendMeld, isPoker, longRunOf } from './meld.ts';
import type { Play } from './moves.ts';
import { type Option, optionsOf, ownMelds, type Position } from './options.ts';
import { closable } from './play.ts';
import { countOf, pointsOf } from './score.ts';
import type { TableView } from './table.ts';
import type { Variant } from './variant.ts';

const PROMISE = 0.4;
const HELD = 7;
const JOKER_KEPT = 40;
const LAST_CARDS = 8;
const FEW_CARDS = 3;
const JOKER_THROWN = 500;
const GIFT = 25;
const GREAT_GIFT = 90;
const LIGHTER = 0.3;
const TAKING = 10;

type Value = (position: Position) => number;

function promised(variant: Variant, melds: readonly Meld[]): number {
  const { row: length, worth } = variant;
  const runs = melds.filter(meld => meld.kind === 'run').map(meld => (Math.min(meld.cards.length, length) / length) ** 2 * (meld.cards.some(isJoker) ? PROMISE : 1));
  const row = melds.some(meld => longRunOf(variant, meld) !== null) ? 1 : PROMISE * Math.max(0, ...runs);
  const four = melds.some(isPoker) ? 1 : melds.some(meld => meld.kind === 'set' && !meld.cards.some(isJoker)) ? PROMISE : 0;
  return worth.row * row + worth.poker * four;
}

function valueOf(variant: Variant, position: Position, kept: number): number {
  const own = ownMelds(position);
  return countOf(variant, own, [], 0, false).points + promised(variant, own) + position.hand.reduce((sum, id) => sum + (isJoker(id) ? kept : 0) - HELD, 0);
}

function forced(variant: Variant, position: Position, value: Value): Option | null {
  return best(optionsOf(variant, position).filter(({ after: { must } }) => position.must.some(id => !must.includes(id)) && must.length <= position.must.length), ({ after }) => value(after));
}

function relieved(variant: Variant, position: Position, value: Value): Position | null {
  if (position.must.length === 0) return position;
  const option = forced(variant, position, value);
  return option === null ? null : relieved(variant, option.after, value);
}

function threatened(variant: Variant, { stock, players, melds, owners }: TableView, own: number): boolean {
  return stock <= LAST_CARDS || (closable(variant, melds.filter((_, index) => owners[index] !== own)) && players.some(({ cards }, seat) => sideOf(seat) !== own && cards <= FEW_CARDS));
}

function given(variant: Variant, id: number, rivals: readonly Meld[]): number {
  return Math.max(0, ...rivals.map(meld => {
    const grown = extendMeld(variant, meld, [id]);
    if (grown === null) return 0;
    return (longRunOf(variant, grown) !== null && longRunOf(variant, meld) === null) || (isPoker(grown) && !isPoker(meld)) ? GREAT_GIFT : GIFT;
  }));
}

function thrown(variant: Variant, { hand, melds, owners, seat }: Position): number {
  const rivals = melds.filter((_, index) => owners[index] !== sideOf(seat));
  const card = best(hand, id => LIGHTER * pointsOf(variant, id) - (isJoker(id) ? JOKER_THROWN : closeness(id, hand, isJoker)) - given(variant, id, rivals));
  if (card === null) throw new Stranded('the bot has nothing to discard');
  return card;
}

function drawing(variant: Variant, { pile }: TableView, position: Position, value: Value): Play {
  const options = (now: Position): Option[] => optionsOf(variant, now);
  const base = value(settled(position, options, value));
  const taken = best(pile.flatMap((id, from) => {
    const freed = relieved(variant, { ...position, hand: [...position.hand, ...pile.slice(from)], must: [id] }, value);
    return freed === null ? [] : [{ id, worth: value(settled(freed, options, value)) }];
  }), ({ worth }) => worth);
  return taken !== null && taken.worth > base + TAKING ? { type: 'take', card: taken.id } : { type: 'draw' };
}

export function decide(variant: Variant, table: TableView, seat: number, watching: readonly number[]): Play {
  if (table.hand === null) throw new Error('a bot cannot play without its hand');
  const position: Position = { seat, melds: table.melds, owners: table.owners, hand: table.hand, must: table.must };
  const kept = threatened(variant, table, sideOf(seat)) ? 0 : JOKER_KEPT;
  const value: Value = now => valueOf(variant, now, kept);
  if (table.phase === 'draw') return drawing(variant, table, position, value);
  if (position.must.length > 0 && forced(variant, position, value) === null) return { type: 'undo' };
  const option = position.must.length > 0 ? forced(variant, position, value) : improving(position, now => optionsOf(variant, now), value);
  if (option === null) return { type: 'discard', card: thrown(variant, position) };
  const { act } = option;
  return act.type === 'lay' ? { ...act, at: entry(spots(table, [act], { own: seat, watching }), 0, 'place') } : act;
}
