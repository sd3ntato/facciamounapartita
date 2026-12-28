import { allied, leadersOf, together } from '../game/pairing.ts';
import { pointsIn } from './cards.ts';
import type { Game } from './state.ts';

export interface Outcome {
  readonly points: readonly number[];
  readonly winners: readonly number[];
}

export function scoresOf(game: Game): number[] {
  return together(game.players.map(({ won }) => pointsIn(won)));
}

export function outcome(game: Game): Outcome | null {
  if (game.phase !== 'over') return null;
  const points = scoresOf(game);
  return { points, winners: leadersOf(points, allied) };
}
