import { sidesOf } from './pairing.ts';
import type { GameName } from './rules.ts';
import type { Seat } from './room.ts';

const LEFT = 0;
const LOST = 1;
const WON = 2;

export interface Side {
  readonly seats: readonly number[];
  readonly standing: number;
}

export function sidesAt(game: GameName, seats: number): number[][] {
  return game === 'scala40' ? Array.from({ length: seats }, (_, seat) => [seat]) : sidesOf(seats);
}

export function verdict(game: GameName, seats: readonly Seat[], winners: readonly number[]): Side[] {
  return sidesAt(game, seats.length).map(side => {
    if (side.every(seat => seats[seat]?.covered === true)) return { seats: side, standing: LEFT };
    return { seats: side, standing: side.some(seat => winners.includes(seat)) ? WON : LOST };
  });
}

export function better(one: Side, other: Side, sides: readonly Side[]): number | null {
  if (one.standing !== other.standing) return one.standing > other.standing ? 1 : 0;
  return one.standing === LOST && sides.every(({ standing }) => standing !== WON) ? 0.5 : null;
}
