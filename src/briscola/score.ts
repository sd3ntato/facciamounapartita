import { worth } from './cards.ts';
import type { Game } from './state.ts';

const PAIRED = 4;

export interface Outcome {
  readonly points: readonly number[];
  readonly winners: readonly number[];
}

export function allied(one: number, other: number, seats: number): boolean {
  return one === other || (seats === PAIRED && (one - other) % 2 === 0);
}

export function outcome(game: Game): Outcome | null {
  if (game.phase !== 'over') return null;
  const seats = game.players.length;
  const taken = game.players.map(({ won }) => won.reduce((total, id) => total + worth(id), 0));
  const points = taken.map((_, seat) => taken.reduce((total, own, other) => total + (allied(seat, other, seats) ? own : 0), 0));
  const best = Math.max(...points);
  const leaders = points.flatMap((own, seat) => (own === best ? [seat] : []));
  const [first] = leaders;
  if (first === undefined) throw new Error('a finished game has no players');
  return { points, winners: leaders.every(seat => allied(first, seat, seats)) ? leaders : [] };
}
