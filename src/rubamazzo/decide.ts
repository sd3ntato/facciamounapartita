import { best } from '../game/best.ts';
import { entry } from '../game/errors.ts';
import { card, DECK } from '../game/neapolitan.ts';
import type { Play } from './moves.ts';
import type { TableView } from './table.ts';
import { playsOf } from './taking.ts';

const COPIES = 4;
const LEFT = 0.35;

export function optionsFor(table: TableView, seat: number): Play[] {
  const tops = table.players.map(({ top }) => top);
  return (table.hand ?? []).flatMap(id => playsOf({ lying: table.lying, tops }, id, seat));
}

function threat(rank: number, table: TableView, seat: number): number {
  const seen = new Set([...table.hand ?? [], ...table.lying, ...table.players.flatMap(({ top }) => (top === null ? [] : [top]))]);
  const copies = COPIES - [...seen].filter(id => card(id).rank === rank).length;
  const hidden = DECK.length - seen.size;
  const rivals = table.players.reduce((sum, { cards }, other) => sum + (other === seat ? 0 : cards), 0);
  return hidden === 0 ? 0 : 1 - (1 - Math.min(1, copies / hidden)) ** rivals;
}

function value(table: TableView, seat: number, play: Play): number {
  const own = entry(table.players, seat, 'player');
  const stolen = play.type === 'steal' ? entry(table.players, play.from, 'player').won : 0;
  const taken = play.type === 'steal' ? stolen + 1 : play.take.length === 0 ? 0 : play.take.length + 1;
  const top = taken > 0 ? play.card : own.top;
  const risk = top === null ? 0 : (own.won + taken) * threat(card(top).rank, table, seat);
  return taken + stolen / Math.max(1, table.players.length - 1) - risk - (taken === 0 ? LEFT * threat(card(play.card).rank, table, seat) : 0);
}

export function decide(table: TableView, seat: number): Play {
  const chosen = best(optionsFor(table, seat), play => value(table, seat, play));
  if (chosen === null) throw new Error('a bot cannot play without its hand');
  return chosen;
}
