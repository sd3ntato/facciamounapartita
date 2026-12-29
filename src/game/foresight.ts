import { best } from './best.ts';
import type { Bond } from './pairing.ts';
import { shuffledAs, token } from './random.ts';
import type { Rules } from './rules.ts';

interface Hidden {
  readonly players: readonly { hand: number[] }[];
  stock: number[];
}

export interface Foresight<Game, Play> {
  readonly worlds: number;
  readonly rounds: number;
  readonly bond: Bond;
  readonly copy: (game: Game) => Game;
  readonly known: (game: Game) => readonly number[];
  readonly options: (game: Game, seat: number) => readonly Play[];
  readonly gained: (game: Game, seat: number) => number;
}

type Playing<Game, Play, Table> = Pick<Rules<Game, Play, Table>, 'decide' | 'play' | 'proceed' | 'rest' | 'table' | 'turn'>;

export function redeal(game: Hidden, seat: number, known: readonly number[], seed: string): void {
  const others = game.players.filter((_, other) => other !== seat);
  const secret = (id: number): boolean => !known.includes(id);
  const cards = shuffledAs([...others.flatMap(({ hand }) => hand), ...game.stock].filter(secret), seed);
  const dealt = (held: readonly number[]): number[] => held.map(id => (secret(id) ? cards.pop() ?? id : id));
  for (const player of others) player.hand = dealt(player.hand);
  game.stock = dealt(game.stock);
}

function ahead<Game, Play>({ bond, gained }: Foresight<Game, Play>, game: Game, seat: number, seats: number): number {
  return Array.from({ length: seats }, (_, other) => (bond(seat, other, seats) ? 1 : -1) * gained(game, other)).reduce((total, points) => total + points, 0);
}

function followed<Game, Play, Table>(rules: Playing<Game, Play, Table>, begun: Game, plays: number): Game {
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
    redeal(world, seat, sight.known(game), `${seed} ${String(index)}`);
    return world;
  });
  const worth = (play: Play): number => worlds.reduce((total, world) => total + ahead(sight, followed(rules, rules.play(sight.copy(world), seat, play), sight.rounds * seats - 1), seat, seats), 0);
  return best(options, worth) ?? first;
}
