import { best } from '../game/best.ts';
import { entry } from '../game/errors.ts';
import { isJoker } from '../game/french.ts';
import { improving, settled } from '../game/greedy.ts';
import type { Meld } from '../game/meld.ts';
import { closeness } from '../game/rows.ts';
import { sideOf } from '../game/sides.ts';
import { spots } from '../game/spots.ts';
import { extendMeld, isPoker, PINNACOLA, pinnacolaOf } from './meld.ts';
import type { Play } from './moves.ts';
import { type Option, optionsOf, ownMelds, type Position } from './options.ts';
import { closable } from './play.ts';
import { countOf, pointsOf } from './score.ts';
import type { TableView } from './table.ts';

const PINNACOLA_WORTH = 120;
const POKER_WORTH = 60;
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

function promised(melds: readonly Meld[]): number {
  const runs = melds.filter(meld => meld.kind === 'run').map(meld => (Math.min(meld.cards.length, PINNACOLA) / PINNACOLA) ** 2 * (meld.cards.some(isJoker) ? PROMISE : 1));
  const row = melds.some(meld => pinnacolaOf(meld) !== null) ? 1 : PROMISE * Math.max(0, ...runs);
  const four = melds.some(isPoker) ? 1 : melds.some(meld => meld.kind === 'set' && !meld.cards.some(isJoker)) ? PROMISE : 0;
  return PINNACOLA_WORTH * row + POKER_WORTH * four;
}

function valueOf(position: Position, kept: number): number {
  const own = ownMelds(position);
  return countOf(own, [], false).points + promised(own) + position.hand.reduce((sum, id) => sum + (isJoker(id) ? kept : 0) - HELD, 0);
}

function forced(position: Position, value: Value): Option | null {
  return best(optionsOf(position).filter(({ after: { must } }) => position.must.some(id => !must.includes(id)) && must.length <= position.must.length), ({ after }) => value(after));
}

function relieved(position: Position, value: Value): Position | null {
  if (position.must.length === 0) return position;
  const option = forced(position, value);
  return option === null ? null : relieved(option.after, value);
}

function threatened({ stock, players, melds, owners }: TableView, own: number): boolean {
  return stock <= LAST_CARDS || (closable(melds.filter((_, index) => owners[index] !== own)) && players.some(({ cards }, seat) => sideOf(seat) !== own && cards <= FEW_CARDS));
}

function given(id: number, rivals: readonly Meld[]): number {
  return Math.max(0, ...rivals.map(meld => {
    const grown = extendMeld(meld, [id]);
    if (grown === null) return 0;
    return (pinnacolaOf(grown) !== null && pinnacolaOf(meld) === null) || (isPoker(grown) && !isPoker(meld)) ? GREAT_GIFT : GIFT;
  }));
}

function thrown({ hand, melds, owners, seat }: Position): number {
  const rivals = melds.filter((_, index) => owners[index] !== sideOf(seat));
  const card = best(hand, id => LIGHTER * pointsOf(id) - (isJoker(id) ? JOKER_THROWN : closeness(id, hand, isJoker)) - given(id, rivals));
  if (card === null) throw new Error('the bot has nothing to discard');
  return card;
}

function drawing({ pile }: TableView, position: Position, value: Value): Play {
  const base = value(settled(position, optionsOf, value));
  const taken = best(pile.flatMap((id, from) => {
    const freed = relieved({ ...position, hand: [...position.hand, ...pile.slice(from)], must: [id] }, value);
    return freed === null ? [] : [{ id, worth: value(settled(freed, optionsOf, value)) }];
  }), ({ worth }) => worth);
  return taken !== null && taken.worth > base + TAKING ? { type: 'take', card: taken.id } : { type: 'draw' };
}

export function decide(table: TableView, seat: number, watching: readonly number[]): Play {
  if (table.hand === null) throw new Error('a bot cannot play without its hand');
  const position: Position = { seat, melds: table.melds, owners: table.owners, hand: table.hand, must: table.must };
  const kept = threatened(table, sideOf(seat)) ? 0 : JOKER_KEPT;
  const value: Value = now => valueOf(now, kept);
  if (table.phase === 'draw') return drawing(table, position, value);
  if (position.must.length > 0 && forced(position, value) === null) return { type: 'undo' };
  const option = position.must.length > 0 ? forced(position, value) : improving(position, optionsOf, value);
  if (option === null) return { type: 'discard', card: thrown(position) };
  const { act } = option;
  return act.type === 'lay' ? { ...act, at: entry(spots(table, [act], { own: seat, watching }), 0, 'place') } : act;
}
