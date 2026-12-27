import { GAMES } from './kin.ts';
import { MAX_SEATS, type Size, SIZES } from './room.ts';
import type { GameName } from './rules.ts';

const ANY = [2, 3, 4] as const;
const EVEN = [2, 4] as const;
const FULL = [4] as const;

export type Seats = typeof ANY | typeof EVEN | typeof FULL;

const SEATS: Readonly<Partial<Record<GameName, Seats>>> = { burraco: EVEN, tressette: EVEN, 'tressette-a-perdere': EVEN, 'scopone-scientifico': FULL, stoppa: FULL };

export function seatsOf(game: GameName): Seats {
  return SEATS[game] ?? ANY;
}

export function sizesAmong(seats: readonly number[]): Size[] {
  return SIZES.filter(size => seats.includes(size));
}

export function sizesOf(game: GameName): Size[] {
  return sizesAmong(seatsOf(game));
}

export function smallest(game: GameName): Size {
  return sizesOf(game)[0] ?? MAX_SEATS;
}

export const DUELS: readonly GameName[] = GAMES.filter(game => smallest(game) === 2);
