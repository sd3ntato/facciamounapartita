import { refuse } from './errors.ts';
import type { Game, Player } from './state.ts';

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
