import { allied } from './pairing.ts';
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
  const all = Array.from({ length: seats }, (_, seat) => seat);
  return all.map(seat => all.filter(other => (game === 'scala40' ? seat === other : allied(seat, other, seats)))).filter(([first], seat) => first === seat);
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
