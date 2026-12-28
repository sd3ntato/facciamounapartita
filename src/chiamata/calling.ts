import { entry, present, refuse } from '../game/errors.ts';
import { RANKS, type Suit } from '../game/neapolitan.ts';
import type { Raise } from './moves.ts';
import type { Best, Game, Offer } from './state.ts';

export const NEEDED = 61;
export const CEILING = 120;
export const LADDER = [1, 3, 10, 9, 8, 7, 6, 5, 4, 2] as const;
export const LOWEST = 2;

export function cardAt(rank: number, suit: Suit): number {
  return suit * RANKS + rank - 1;
}

export function ranksUnder(best: Offer | null): number[] {
  return best === null ? [...LADDER] : LADDER.slice(LADDER.findIndex(rank => rank === best.rank) + 1);
}

export function roomOver(best: Offer | null): number {
  return best?.rank === LOWEST ? CEILING - best.points : 0;
}

export function raisedTo(best: Offer | null, by: Raise): number {
  if (best === null) throw new Error('nobody has called a card');
  return best.points + by;
}

export function firstAfter({ dealer, players }: { readonly dealer: number; readonly players: readonly unknown[] }): number {
  return (dealer + 1) % players.length;
}

function advance(game: Game, seat: number): void {
  const { best, players } = game;
  const next = players.map((_, step) => (seat + step + 1) % players.length).find(other => !entry(players, other, 'player').passed);
  if (next === undefined) game.phase = 'passed';
  else game.turn = next;
  const highest = best?.rank === LOWEST && roomOver(best) === 0;
  if (best === null || (next !== best.seat && !highest)) return;
  game.phase = 'name';
  game.turn = best.seat;
}

function offer(game: Game, best: Best): void {
  game.best = best;
  entry(game.players, best.seat, 'player').offer = { rank: best.rank, points: best.points };
  advance(game, best.seat);
}

export function pass(game: Game, seat: number): void {
  entry(game.players, seat, 'player').passed = true;
  advance(game, seat);
}

export function call(game: Game, seat: number, rank: number): void {
  refuse(!ranksUnder(game.best).includes(rank), 'devi chiamare una carta più bassa');
  offer(game, { seat, rank, points: NEEDED });
}

export function raise(game: Game, seat: number, by: Raise): void {
  const { best } = game;
  const { rank } = present(best, 'non ha ancora chiamato nessuno');
  refuse(rank !== LOWEST, 'si sale a punti solo dopo il due');
  refuse(by > roomOver(best), `più di ${String(CEILING)} punti non ci sono`);
  offer(game, { seat, rank, points: raisedTo(best, by) });
}

export function name(game: Game, suit: Suit): void {
  if (game.best === null) throw new Error('nobody has called a card');
  const called = cardAt(game.best.rank, suit);
  const partner = game.players.findIndex(({ hand }) => hand.includes(called));
  if (partner < 0) throw new Error('the called card is in no hand');
  Object.assign(game, { called, partner, phase: 'play', turn: firstAfter(game) });
}
