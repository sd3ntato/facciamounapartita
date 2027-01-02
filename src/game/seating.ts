import { GAMES } from './kin.ts';
import { type Size, SIZES } from './room.ts';
import type { GameName } from './rules.ts';

const ANY = [2, 3, 4] as const;
const EVEN = [2, 4] as const;
const THREE = [3] as const;
const FULL = [4] as const;
const FIVE = [5] as const;

export type Seats = typeof ANY | typeof EVEN | typeof THREE | typeof FULL | typeof FIVE;

const SEATS: Readonly<Record<GameName, Seats>> = { scala40: ANY, briscola: ANY, scopa: ANY, 'asso-piglia-tutto': ANY, ramino: ANY, cirulla: ANY, rubamazzo: ANY, burraco: ANY, tressette: EVEN, 'tressette-a-perdere': EVEN, 'scopone-scientifico': FULL, stoppa: FULL, 'briscola-in-5': FIVE, 'la-fiera': FIVE, machiavelli: EVEN, pinnacola: EVEN, pinella: EVEN, canasta: EVEN, marafone: FULL, bestia: FULL, 'sette-e-mezzo': EVEN, cucu: EVEN, 'ramino-pokerato': EVEN, dubito: FULL, 'scopa-a-15': ANY, asino: ANY, 'uomo-nero': ANY, 'peppa-tencia': FULL, trentuno: ANY, zecchinetta: ANY, telesina: ANY, terziglio: THREE, 'terziglio-bolognese': THREE, belote: FULL, tarocchino: FULL };

export function seatsOf(game: GameName): Seats {
  return SEATS[game];
}

export function sizesAmong(seats: readonly number[]): Size[] {
  return SIZES.filter(size => seats.includes(size));
}

export function sizesOf(game: GameName): Size[] {
  return sizesAmong(seatsOf(game));
}

function sure(size: Size | undefined): Size {
  if (size === undefined) throw new Error('no table fits this game');
  return size;
}

export function smallestAmong(seats: readonly number[]): Size {
  return sure(sizesAmong(seats)[0]);
}

export function largestAmong(seats: readonly number[]): Size {
  return sure(sizesAmong(seats).at(-1));
}

export function smallest(game: GameName): Size {
  return smallestAmong(seatsOf(game));
}

export const DUELS: readonly GameName[] = GAMES.filter(game => smallest(game) === 2);
