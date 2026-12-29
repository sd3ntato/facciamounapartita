import { cardsOf, type Draft } from '../game/laid.ts';
import { type Sides, spots } from '../game/spots.ts';
import { entry } from '../game/errors.ts';
import { makeMeld } from '../scala40/combine.ts';
import type { Play } from './moves.ts';
import { sound } from './play.ts';
import { solve } from './solve.ts';
import type { TableView } from './table.ts';

type Groups = readonly (readonly number[])[];

function heldBy({ hand }: TableView): readonly number[] {
  if (hand === null) throw new Error('a bot cannot play without its hand');
  return hand;
}

function joined(groups: Groups, hand: readonly number[]): Groups {
  for (const id of hand) {
    const index = groups.findIndex(group => makeMeld([...group, id]) !== null);
    if (index >= 0) return joined(groups.map((group, at) => (at === index ? [...group, id] : group)), hand.filter(other => other !== id));
  }
  return groups;
}

export function plain({ settled }: TableView, hand: readonly number[]): Groups {
  const own = solve([], hand) ?? [];
  const laid = own.flat();
  return joined([...settled.map(({ cards }) => cards), ...own], hand.filter(id => !laid.includes(id)));
}

export function fullest(table: TableView, hand: readonly number[]): Groups {
  const simple = plain(table, hand);
  const solved = solve(cardsOf(table.settled), hand) ?? [];
  return solved.flat().length > simple.flat().length ? solved : simple;
}

function shared(one: readonly number[], other: readonly number[]): number {
  return one.filter(id => other.includes(id)).length;
}

export function arranged(table: TableView, groups: Groups, sides: Sides): Draft[] {
  const free = [...table.settled];
  const kept = groups.map((cards): Draft | null => {
    const [nearest] = [...free].sort((one, other) => shared(other.cards, cards) - shared(one.cards, cards));
    if (nearest === undefined || shared(nearest.cards, cards) === 0) return null;
    free.splice(free.indexOf(nearest), 1);
    return { ...nearest, cards };
  });
  const lying = kept.filter(group => group !== null);
  const fresh = groups.filter((_, index) => kept[index] === null);
  const places = spots({ players: table.players, melds: lying, places: lying.map(({ at }) => at) }, fresh.map(cards => ({ cards })), sides);
  const key = Math.max(-1, ...table.settled.map(group => group.key)) + 1;
  return [...lying, ...fresh.map((cards, index) => ({ key: key + index, cards, at: entry(places, index, 'place') }))];
}

function deciding(table: TableView, seat: number, watching: readonly number[], wished: (table: TableView, hand: readonly number[]) => Groups): Play {
  const hand = heldBy(table);
  const laid = cardsOf(table.settled).length;
  if (cardsOf(table.draft).length > laid && sound(table.draft)) return { type: 'done' };
  const groups = wished(table, hand);
  if (groups.flat().length === laid) return { type: 'draw' };
  return { type: 'stage', groups: arranged(table, groups, { own: seat, watching }), live: false };
}

export function decide(table: TableView, seat: number, watching: readonly number[]): Play {
  return deciding(table, seat, watching, plain);
}

export function ponder(table: TableView, seat: number, watching: readonly number[]): Play {
  return deciding(table, seat, watching, fullest);
}
