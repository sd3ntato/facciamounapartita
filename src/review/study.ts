import type { AnyTable } from '../views.ts';
import { entry, GameError } from '../game/errors.ts';
import { type Foresight, type Hidden, shuffleTogether } from '../game/foresight.ts';
import { type Bond, bondOf } from '../game/pairing.ts';
import type { GameName, Rules } from '../game/rules.ts';

type Handed = Pick<Hidden, 'players'>;

export interface Study<G, P, T> {
  readonly rules: Rules<G, P, T>;
  readonly bond: Bond;
  readonly options: (game: G, seat: number) => readonly P[];
  readonly veil: (game: G, seat: number, seed: string) => void;
}

export type Offer<G, P> = (hand: readonly number[], game: G) => readonly P[];

export function legal<G, P, T>(rules: Rules<G, P, T>, game: G, seat: number, play: P): boolean {
  try {
    rules.play(structuredClone(game), seat, play);
    return true;
  } catch (error) {
    if (error instanceof GameError) return false;
    throw error;
  }
}

export function others(game: Handed, seat: number): number[][] {
  return game.players.filter((_, other) => other !== seat).map(({ hand }) => hand);
}

export function seen<G extends Hidden, P, T extends AnyTable>(name: GameName, rules: Rules<G, P, T>, sight: Foresight<G, P>): Study<G, P, T> {
  return { rules, bond: bondOf(name), options: sight.options, veil: (game, seat, seed) => { shuffleTogether([...others(game, seat), game.stock], sight.known(game, seat), seed); } };
}

export function tried<G extends Handed, P, T extends AnyTable>(name: GameName, rules: Rules<G, P, T>, offer: Offer<G, NoInfer<P>>, buried: (game: G) => readonly number[][]): Study<G, P, T> {
  return {
    rules,
    bond: bondOf(name),
    options: (game, seat) => [rules.decide(rules.table(game, seat), seat, []), ...offer(entry(game.players, seat, 'player').hand, game)].filter(play => legal(rules, game, seat, play)),
    veil: (game, seat, seed) => { shuffleTogether([...others(game, seat), ...buried(game)], [], seed); },
  };
}
