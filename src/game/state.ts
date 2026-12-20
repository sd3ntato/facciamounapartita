import { refuse } from './errors.ts';
import type { Meld } from './meld.ts';

export type Phase = 'draw' | 'play' | 'scored' | 'over';

export interface Player {
  hand: number[];
  opened: boolean;
  score: number;
  out: boolean;
}

export interface Outcome {
  readonly closer: number | null;
  readonly penalties: readonly number[];
}

export interface Taken {
  readonly card: number;
  readonly before: Game;
}

export interface Game {
  players: Player[];
  dealer: number;
  turn: number;
  phase: Phase;
  stock: number[];
  discard: number[];
  melds: Meld[];
  openedNow: boolean;
  taken: Taken | null;
  outcome: Outcome | null;
}

export function player(game: Game, seat: number): Player {
  const found = game.players[seat];
  if (found === undefined) throw new Error(`seat ${String(seat)} has no player`);
  return found;
}

export function following(players: readonly Player[], from: number): number {
  for (let step = 1; step <= players.length; step += 1) {
    const seat = (from + step) % players.length;
    if (players[seat]?.out === false) return seat;
  }
  throw new Error('no player is left in the game');
}

export function drawing(game: Game, seat: number): Player {
  refuse(game.turn !== seat || game.phase !== 'draw', game.phase === 'play' && game.turn === seat ? 'hai già pescato' : 'non è il tuo turno di pescare');
  return player(game, seat);
}

export function playing(game: Game, seat: number): Player {
  refuse(game.turn !== seat || game.phase !== 'play', game.phase === 'draw' && game.turn === seat ? 'prima devi pescare' : 'non è il tuo turno');
  return player(game, seat);
}
