import { penalty } from './points.ts';
import type { Game } from './state.ts';

export const LIMIT = 101;

export function settle(game: Game, closer: number | null): void {
  const penalties: number[] = [];
  game.players.forEach((held, seat) => {
    const lost = held.out || seat === closer ? 0 : penalty(held.hand);
    held.score += lost;
    held.out ||= !game.quick && held.score >= LIMIT;
    penalties.push(lost);
  });
  game.outcome = { closer, penalties };
  game.taken = null;
  game.phase = !game.quick && game.players.filter(held => !held.out).length > 1 ? 'scored' : 'over';
}

export function winner(game: Game): number | null {
  if (game.phase !== 'over') return null;
  const left = game.players.filter(held => !held.out);
  const lowest = Math.min(...left.map(held => held.score));
  const [champion, ...others] = left.filter(held => held.score === lowest);
  return champion === undefined || (game.quick && others.length > 0) ? null : game.players.indexOf(champion);
}
