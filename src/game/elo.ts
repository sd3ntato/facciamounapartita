import { entry } from './errors.ts';
import type { Seat } from './room.ts';
import { better, type Side } from './verdict.ts';

export const START = 1500;
const SWING = 32;
const SPREAD = 400;

function average(side: Side, ratings: readonly number[]): number {
  return side.seats.reduce((total, seat) => total + entry(ratings, seat, 'rating'), 0) / side.seats.length;
}

export function changes(sides: readonly Side[], seats: readonly Seat[], ratings: readonly number[]): number[] {
  const strengths = sides.map(side => average(side, ratings));
  const moved = seats.map(() => 0);
  sides.forEach((one, index) => {
    const swings = sides.map((other, against) => {
      const score = index === against ? null : better(one, other, sides);
      if (score === null) return 0;
      const expected = 1 / (1 + 10 ** ((entry(strengths, against, 'side') - entry(strengths, index, 'side')) / SPREAD));
      return SWING * (score - expected) / (sides.length - 1);
    });
    const swing = Math.round(swings.reduce((total, one) => total + one, 0));
    for (const seat of one.seats) moved[seat] = seats[seat]?.covered === true ? Math.min(swing, 0) : swing;
  });
  return moved;
}
