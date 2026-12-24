import { card, DECK } from '../game/neapolitan.ts';
import { allied } from '../game/pairing.ts';
import { rivalsAfter } from '../game/trick.ts';
import { beats, playable, strength, thirds, thirdsIn, WHOLE } from './cards.ts';
import type { Play } from './moves.ts';
import { holder, ledIn } from './play.ts';
import type { TableView } from './table.ts';

export interface Weights {
  readonly lead: number;
  readonly kept: readonly [number, number, number];
  readonly length: number;
}

export const WEIGHTS: Weights = { lead: -0.09, kept: [0.62, 1.1, 1.65], length: 0.38 };
const ACE_STRENGTH = 7;

function heldElsewhere(table: TableView, hand: readonly number[], best: number): number {
  const seen = [...hand, ...table.gone, ...table.trick.map(thrown => thrown.card)];
  const hidden = DECK.filter(({ id }) => !seen.includes(id));
  const higher = hidden.filter(({ id }) => beats(id, best)).length;
  const rival = table.players[(table.turn + 1) % table.players.length]?.cards ?? 0;
  return hidden.length === 0 ? 0 : 1 - (1 - Math.min(1, rival / hidden.length)) ** higher;
}

function value(id: number, table: TableView, seat: number, hand: readonly number[], weights: Weights): number {
  const seats = table.players.length;
  const best = holder(table.trick);
  const leads = best === null || beats(id, best.card);
  const winning = leads ? id : best.card;
  const ours = leads || allied(seat, best.seat, seats);
  const closing = table.stock === 0 && hand.length === 1 ? WHOLE : 0;
  const stake = thirdsIn(table.trick.map(thrown => thrown.card)) + thirds(id) + closing;
  const chance = ours ? (1 - heldElsewhere(table, hand, winning)) ** rivalsAfter(table.trick, seat, seats) : 0;
  const kept = weights.kept[strength(id) - ACE_STRENGTH] ?? 0;
  const long = best === null ? weights.length * hand.filter(other => card(other).suit === card(id).suit).length : 0;
  return (2 * chance - 1) * stake + chance * weights.lead - kept + long;
}

export function decideWith(table: TableView, seat: number, weights: Weights): Play {
  const hand = table.hand ?? [];
  const [first, ...others] = playable(hand, ledIn(table.trick)).sort((a, b) => strength(a) - strength(b));
  if (first === undefined) throw new Error('a bot cannot play without its hand');
  return { type: 'throw', card: others.reduce((best, id) => (value(id, table, seat, hand, weights) > value(best, table, seat, hand, weights) ? id : best), first) };
}

export function decide(table: TableView, seat: number): Play {
  return decideWith(table, seat, WEIGHTS);
}
