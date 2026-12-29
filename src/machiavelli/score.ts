import type { Game } from './state.ts';

export const TARGET = 20;

function lowest(values: readonly number[]): number[] {
  const least = Math.min(...values);
  return values.flatMap((value, seat) => (value === least ? [seat] : []));
}

export function scoresOf(game: Game): number[] {
  return game.players.map(({ score }) => score);
}

export function settle(game: Game, closer: number | null): void {
  const penalties = game.players.map(({ hand }) => hand.length);
  game.players.forEach((player, seat) => { player.score += penalties[seat] ?? 0; });
  const scores = scoresOf(game);
  const first = lowest(scores);
  const ended = game.quick || (Math.max(...scores) >= TARGET && first.length === 1);
  game.outcome = { closer, penalties, winners: ended && first.length === 1 ? first : [] };
  game.phase = ended ? 'over' : 'scored';
}
