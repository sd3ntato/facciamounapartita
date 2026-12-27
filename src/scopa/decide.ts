import { best } from '../game/best.ts';
import { card } from '../game/neapolitan.ts';
import type { Play } from './moves.ts';
import { COINS, prime, SETTEBELLO } from './score.ts';
import type { ScopaName } from './state.ts';
import type { TableView } from './table.ts';
import { ACE, takes } from './taking.ts';

const COPIES = 4;
const HIGHEST = 10;
const CARD = 1;
const COIN = 1.5;
const BEST_COIN = 7;
export const SWEEP = 9;
const EXPOSED = 0.3;
const SETTEBELLO_LEFT = 6;
const PLAIN_PRIME = 15;

export function worth(id: number): number {
  const coin = card(id).suit === COINS ? COIN : 0;
  return CARD + coin + (id === SETTEBELLO ? BEST_COIN : 0) + Math.max(0, prime(id) - PLAIN_PRIME) / 2;
}

export function total(ids: readonly number[], measure: (id: number) => number): number {
  return ids.reduce((sum, id) => sum + measure(id), 0);
}

function held(rank: number, table: TableView, rest: readonly number[], hand: readonly number[], take: readonly number[]): number {
  const rival = table.players[(table.turn + 1) % table.players.length]?.cards ?? 0;
  const hidden = table.stock + total(table.players.map(({ cards }) => cards), cards => cards) - hand.length;
  const copies = COPIES - [...new Set([...rest, ...hand, ...take])].filter(id => card(id).rank === rank).length;
  if (hidden <= 0 || copies <= 0) return 0;
  return 1 - (1 - Math.min(1, copies / hidden)) ** (rival === 0 ? 1 : rival);
}

function risk(table: TableView, rest: readonly number[], hand: readonly number[], take: readonly number[]): number {
  if (rest.length === 0) return 0;
  const sum = total(rest, id => card(id).rank);
  const swept = sum > HIGHEST ? 0 : SWEEP * held(sum, table, rest, hand, take);
  const grabbed = table.game !== 'asso-piglia-tutto' || rest.some(id => card(id).rank === ACE) ? 0 : held(ACE, table, rest, hand, take) * (SWEEP + (1 - EXPOSED) * total(rest, worth));
  return swept + grabbed + EXPOSED * total(rest, worth) + (rest.includes(SETTEBELLO) ? SETTEBELLO_LEFT : 0);
}

function value(table: TableView, { card: id, take }: Play): number {
  const hand = table.hand ?? [];
  const taken = take.length === 0 ? [] : [...take, id];
  const rest = [...table.lying, id].filter(other => !taken.includes(other));
  const ending = table.stock === 0 && table.players.every(({ cards }, seat) => cards === (seat === table.turn ? 1 : 0));
  const sweep = taken.length > 0 && rest.length === 0 && !ending ? SWEEP : 0;
  return total(taken, worth) + sweep - risk(table, rest, hand, taken);
}

export function optionsOf(hand: readonly number[], lying: readonly number[], name: ScopaName): Play[] {
  return hand.flatMap(id => {
    const found = takes(lying, id, name);
    return (found.length === 0 ? [[]] : found).map((take): Play => ({ type: 'lay', card: id, take }));
  });
}

export function decide(table: TableView): Play {
  const chosen = best(optionsOf(table.hand ?? [], table.lying, table.game), play => value(table, play));
  if (chosen === null) throw new Error('a bot cannot play without its hand');
  return chosen;
}
