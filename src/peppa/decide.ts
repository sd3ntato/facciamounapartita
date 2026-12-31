import { best } from '../game/best.ts';
import { PLAIN_DECK, plain } from '../game/french.ts';
import { single } from '../game/pairing.ts';
import { rivalsAfter } from '../game/trick.ts';
import { beats, playable, pointsIn, pointsOf, strength, TENCIA } from './cards.ts';
import { GIVEN, type Play } from './moves.ts';
import { holder, ledIn } from './play.ts';
import type { TableView } from './table.ts';

const IDS = PLAIN_DECK.map(({ id }) => id);
const { suit: BLACK } = plain(TENCIA);
const COVER = 4;
const LOADED = 2.1;
const DANGER = 0.1;
const HUNTED = 0.35;
const LONG = 0.05;

function company(hand: readonly number[], id: number): number {
  return hand.filter(other => plain(other).suit === plain(id).suit).length;
}

export function burden(hand: readonly number[], id: number): number {
  const mates = company(hand, id);
  if (plain(id).suit !== BLACK) return strength(id) + pointsOf(id) * 1.5 - mates;
  if (id === TENCIA) return mates > COVER ? 0 : 40;
  return beats(id, TENCIA) && mates <= COVER ? 25 : -mates;
}

export function heaviest(hand: readonly number[]): number[] {
  return [...hand].sort((a, b) => burden(hand, b) - burden(hand, a));
}

function costing(table: TableView, seat: number, hand: readonly number[]): (id: number) => number {
  const { trick, gone, players } = table;
  const thrown = trick.map(({ card }) => card);
  const seen = new Set([...hand, ...gone, ...thrown]);
  const hidden = IDS.filter(id => !seen.has(id));
  const rival = players[(seat + 1) % players.length]?.cards ?? 0;
  const missing = hidden.length === 0 ? 1 : 1 - Math.min(1, rival / hidden.length);
  const rivals = rivalsAfter(trick, seat, players.length, single);
  const held = holder(trick);
  const lying = pointsIn(thrown);
  const average = hidden.length === 0 ? 0 : pointsIn(hidden) / hidden.length;
  const abroad = hidden.includes(TENCIA);
  return id => {
    const leads = held === null || beats(id, held.card);
    const safe = missing ** hidden.filter(other => beats(other, id)).length;
    const taking = leads ? safe ** rivals : 0;
    const trap = abroad && rivals > 0 && beats(id, TENCIA) ? pointsOf(TENCIA) * HUNTED : 0;
    const coming = average * rivals * LOADED + trap;
    const leading = held === null ? LONG * company(hand, id) : 0;
    return taking * (lying + pointsOf(id) + coming) - (1 - taking) * pointsOf(id) - DANGER * Math.max(0, burden(hand, id)) + leading;
  };
}

export function decide(table: TableView, seat: number): Play {
  const hand = table.hand ?? [];
  if (table.phase === 'give') return { type: 'give', cards: heaviest(hand).slice(0, GIVEN) };
  const cost = costing(table, seat, hand);
  const chosen = best(playable(hand, ledIn(table.trick)).sort((a, b) => strength(a) - strength(b)), id => -cost(id));
  if (chosen === null) throw new Error('a bot cannot play without its hand');
  return { type: 'throw', card: chosen };
}
