import { card, RANKS } from '../game/neapolitan.ts';
import type { Game, Player } from './state.ts';
import { FIFTEEN, MATTA } from './taking.ts';

const LOW = 9;
const FOR_LOW = 3;
const FOR_EQUAL = 10;
const HAND = 3;

interface Declared {
  readonly sweeps: number;
  readonly matta: readonly number[];
}

function wildRange(limit: number): number[] {
  return Array.from({ length: Math.min(RANKS, Math.max(0, limit)) }, (_, index) => index + 1);
}

function ranksOf(ids: readonly number[]): number[] {
  return ids.filter(id => id !== MATTA).map(id => card(id).rank);
}

function sumOf(ranks: readonly number[]): number {
  return ranks.reduce((sum, rank) => sum + rank, 0);
}

export function declared(hand: readonly number[]): Declared | null {
  if (hand.length !== HAND) return null;
  const wild = hand.includes(MATTA);
  const ranks = ranksOf(hand);
  const [first] = ranks;
  if (first !== undefined && ranks.every(rank => rank === first)) return { sweeps: FOR_EQUAL, matta: wild ? [first] : [] };
  const left = LOW - sumOf(ranks);
  if (wild) return left > 0 ? { sweeps: FOR_LOW, matta: wildRange(left) } : null;
  return left < 0 ? null : { sweeps: FOR_LOW, matta: [] };
}

export function openingSweeps(lying: readonly number[]): number {
  const sum = sumOf(ranksOf(lying));
  const reaches = (total: number): boolean => (lying.includes(MATTA) ? wildRange(RANKS).includes(total - sum) : sum === total);
  return [FIFTEEN, FIFTEEN * 2].findIndex(reaches) + 1;
}

export function callFor(game: Game, player: Player, seat: number): void {
  const found = declared(player.hand);
  if (found === null) return;
  player.bonus += found.sweeps;
  player.shown = true;
  if (player.hand.includes(MATTA)) game.matta = found.matta;
  game.call = { seat, sweeps: found.sweeps };
  game.phase = 'called';
}
