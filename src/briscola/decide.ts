import { beats, strength, worth } from './cards.ts';
import { best } from '../game/best.ts';
import { card } from '../game/neapolitan.ts';
import { allied } from '../game/pairing.ts';
import { rivalsAfter } from '../game/trick.ts';
import type { Play } from './moves.ts';
import { holder } from './play.ts';
import type { TableView } from './table.ts';

const TRUMP_KEPT = 3;
const POINTS_KEPT = 2;
const TRUMP_BEATEN = 0.25;
const PLAIN_BEATEN = 0.6;

function trumps(id: number, table: TableView): boolean {
  return card(id).suit === card(table.trump).suit;
}

function kept(id: number, table: TableView): number {
  return trumps(id, table) && table.stock > 0 ? TRUMP_KEPT + POINTS_KEPT * worth(id) : 0;
}

function lasting(id: number, table: TableView, rivals: number): number {
  const beaten = trumps(id, table) ? TRUMP_BEATEN * (1 - worth(id) / worth(0)) : PLAIN_BEATEN;
  return (1 - beaten) ** rivals;
}

function value(id: number, table: TableView, seat: number): number {
  const seats = table.players.length;
  const held = holder(table.trick, table.trump);
  const leads = held === null || beats(id, held.card, card(table.trump).suit);
  const winning = leads ? id : held.card;
  const ours = leads || allied(seat, held.seat, seats);
  const stake = table.trick.reduce((total, thrown) => total + worth(thrown.card), worth(id));
  const chance = ours ? lasting(winning, table, rivalsAfter(table.trick, seat, seats, allied)) : 0;
  return (2 * chance - 1) * stake - kept(id, table);
}

export function decide(table: TableView, seat: number): Play {
  const chosen = best([...table.hand ?? []].sort((a, b) => strength(a) - strength(b)), id => value(id, table, seat));
  if (chosen === null) throw new Error('a bot cannot play without its hand');
  return { type: 'throw', card: chosen };
}
