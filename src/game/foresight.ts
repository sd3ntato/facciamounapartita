import { best } from './best.ts';
import type { Bond } from './pairing.ts';
import { shuffledAs, token } from './random.ts';
import type { Rules } from './rules.ts';

export interface Hidden {
  readonly players: readonly { hand: number[] }[];
  stock: number[];
}

export interface Foresight<Game, Play> {
  readonly worlds: number;
  readonly rounds: number;
  readonly bond: Bond;
  readonly copy: (game: Game) => Game;
  readonly known: (game: Game, seat: number) => readonly number[];
  readonly options: (game: Game, seat: number) => readonly Play[];
  readonly gained: (game: Game, seat: number) => number;
}

type Playing<Game, Play, Table> = Pick<Rules<Game, Play, Table>, 'decide' | 'play' | 'proceed' | 'rest' | 'table' | 'turn'>;

export function shuffleTogether(piles: readonly number[][], known: readonly number[], seed: string): void {
  const secret = (id: number): boolean => !known.includes(id);
  const cards = shuffledAs(piles.flat().filter(secret), seed);
  for (const pile of piles) pile.splice(0, pile.length, ...pile.map(id => (secret(id) ? cards.pop() ?? id : id)));
}

export function redeal(game: Hidden, seat: number, known: readonly number[], seed: string): void {
  shuffleTogether([...game.players.filter((_, other) => other !== seat).map(({ hand }) => hand), game.stock], known, seed);
}

function ahead<Game, Play>({ bond, gained }: Foresight<Game, Play>, game: Game, seat: number, seats: number): number {
  return Array.from({ length: seats }, (_, other) => (bond(seat, other, seats) ? 1 : -1) * gained(game, other)).reduce((total, points) => total + points, 0);
}

export function followed<Game, Play, Table>(rules: Playing<Game, Play, Table>, begun: Game, plays: number): Game {
  let game = begun;
  let left = plays;
  for (;;) {
    while (rules.rest(game) !== null) game = rules.proceed(game);
    const turn = rules.turn(game);
    if (turn === null || left === 0) return game;
    game = rules.play(game, turn, rules.decide(rules.table(game, turn), turn, []));
    left -= 1;
  }
}

export function foreseen<Game extends Hidden, Play, Table>(rules: Playing<Game, Play, Table>, sight: Foresight<Game, Play>, game: Game, seat: number): Play {
  const options = sight.options(game, seat);
  const [first, ...others] = options;
  if (first === undefined) throw new Error('a bot cannot play without its hand');
  if (others.length === 0) return first;
  const seats = game.players.length;
  const seed = token();
  const worlds = Array.from({ length: sight.worlds }, (_, index) => {
    const world = sight.copy(game);
    redeal(world, seat, sight.known(game, seat), `${seed} ${String(index)}`);
    return world;
  });
  const worth = (play: Play): number => worlds.reduce((total, world) => total + ahead(sight, followed(rules, rules.play(sight.copy(world), seat, play), sight.rounds * seats - 1), seat, seats), 0);
  return best(options, worth) ?? first;
}
