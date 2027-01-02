import type { Shuffle } from './random.ts';
import type { Room } from './room.ts';

export type GameName = 'scala40' | 'briscola' | 'scopa' | 'burraco' | 'tressette' | 'asso-piglia-tutto' | 'tressette-a-perdere' | 'scopone-scientifico' | 'ramino' | 'stoppa' | 'briscola-in-5' | 'cirulla' | 'rubamazzo' | 'la-fiera' | 'machiavelli' | 'pinnacola' | 'canasta' | 'marafone' | 'bestia' | 'ramino-pokerato' | 'pinella' | 'dubito' | 'cucu' | 'sette-e-mezzo' | 'tarocchino' | 'belote' | 'terziglio' | 'terziglio-bolognese' | 'telesina' | 'zecchinetta' | 'trentuno' | 'peppa-tencia' | 'uomo-nero' | 'asino' | 'scopa-a-15';

export interface Tally {
  readonly account: string;
  readonly played: number;
  readonly won: number;
  readonly closed: number;
}

export interface Rules<Game, Play, Table> {
  readonly begin: (seats: number, quick: boolean, shuffle: Shuffle) => Game;
  readonly play: (game: Game, seat: number, move: Play) => Game;
  readonly next: (game: Game, shuffle: Shuffle) => Game;
  readonly agree: (game: Game, seat: number) => Game;
  readonly agreed: (game: Game, seat: number) => boolean;
  readonly again: (game: Game, shuffle: Shuffle) => Game;
  readonly over: (game: Game) => boolean;
  readonly active: (game: Game, seat: number) => boolean;
  readonly folded: (game: Game, seat: number) => boolean;
  readonly turn: (game: Game) => number | null;
  readonly opening: (game: Game) => boolean;
  readonly watching: number;
  readonly rest: (game: Game) => number | null;
  readonly proceed: (game: Game) => Game;
  readonly unattended: (game: Game) => Game;
  readonly relinquish: (game: Game) => Game;
  readonly decide: (table: Table, seat: number, people: readonly number[]) => Play;
  readonly ponder: ((game: Game, seat: number) => Play) | null;
  readonly table: (game: Game, seat: number | null) => Table;
  readonly scores: (game: Game) => readonly number[];
  readonly winners: (game: Game) => readonly number[];
  readonly fewest: boolean;
  readonly seats: readonly number[];
  readonly tally: (before: Room<Game>, after: Room<Game>) => Tally[];
}
