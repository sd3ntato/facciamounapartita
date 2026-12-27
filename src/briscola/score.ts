import { allied, leadersOf, together } from '../game/pairing.ts';
import { worth } from './cards.ts';
import type { Game } from './state.ts';

export interface Outcome {
  readonly points: readonly number[];
  readonly winners: readonly number[];
}

export function scoresOf(game: Game): number[] {
  return together(game.players.map(({ won }) => won.reduce((total, id) => total + worth(id), 0)));
}

export function outcome(game: Game): Outcome | null {
  if (game.phase !== 'over') return null;
  const points = scoresOf(game);
  return { points, winners: leadersOf(points, allied) };
}
