import { best } from '../game/best.ts';
import { entry } from '../game/errors.ts';
import { KING, SUITS } from '../game/french.ts';
import { DECK, rankOf } from './cards.ts';
import type { Play } from './moves.ts';
import type { ClaimView, TableView } from './table.ts';

const COPIES = SUITS.length;
const TIMID = 0.8;
const FORCED = 0.7;
const TELLING: readonly number[] = [0.75, 0.2, 0.05, 0];

function chosen(from: number, count: number): number {
  return Array.from({ length: count }, (_, step) => (from - step) / (step + 1)).reduce((ways, factor) => ways * factor, 1);
}

function chanceOf(found: number, wanted: number, unseen: number, held: number): number {
  return found > wanted || held - found > unseen - wanted ? 0 : chosen(wanted, found) * chosen(unseen - wanted, held - found) / chosen(unseen, held);
}

function lying({ seat, rank, count }: ClaimView, { players }: TableView, hand: readonly number[]): number {
  const left = COPIES - hand.filter(id => rankOf(id) === rank).length;
  if (count > left) return 1;
  const unseen = DECK.length - hand.length;
  const held = entry(players, seat, 'player').cards + count;
  const truth = chanceOf(count, left, unseen, held);
  const lie = chanceOf(0, left, unseen, held) * entry(TELLING, count - 1, 'share');
  return lie / (truth + lie);
}

function turnsUntil(rank: number, now: number, seats: number): number {
  const turns = Array.from({ length: KING }, (_, turn) => turn).find(turn => (now - 1 + turn * seats) % KING === rank - 1);
  if (turns === undefined) throw new Error(`nobody ever calls ${String(rank)}`);
  return turns;
}

export function decide(table: TableView): Play {
  const { hand, claim, rank, players } = table;
  if (hand === null) throw new Error('a bot cannot play without its hand');
  const right = hand.filter(id => rankOf(id) === rank);
  if (claim !== null && lying(claim, table, hand) > (right.length === 0 ? FORCED : TIMID)) return { type: 'doubt', rank: claim.rank };
  if (right.length > 0) return { type: 'claim', cards: right };
  const spare = best(hand, id => turnsUntil(rankOf(id), rank, players.length));
  if (spare === null) throw new Error('a player without cards is still playing');
  return { type: 'claim', cards: [spare] };
}
