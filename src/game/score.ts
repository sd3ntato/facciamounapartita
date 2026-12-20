import { penalty } from './points.ts';
import type { Game } from './state.ts';

export const LIMIT = 101;

export function settle(game: Game, closer: number | null): void {
  const penalties: number[] = [];
  game.players.forEach((held, seat) => {
    const lost = held.out || seat === closer ? 0 : penalty(held.hand);
    held.score += lost;
    held.out ||= held.score >= LIMIT;
    penalties.push(lost);
  });
  game.outcome = { closer, penalties };
  game.taken = null;
  game.phase = game.players.filter(held => !held.out).length > 1 ? 'scored' : 'over';
}

export function winner(game: Game): number | null {
  if (game.phase !== 'over') return null;
  const seat = game.players.findIndex(held => !held.out);
  return seat < 0 ? null : seat;
}
