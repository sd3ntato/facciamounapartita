import type { Recording } from './recording.ts';
import { RELINQUISHED, TAKEN_BACK } from './recording.ts';
import type { Rules } from './rules.ts';
import { sameCards } from './steps.ts';

export interface Replay<Game> {
  readonly game: Game;
  readonly past: readonly Game[];
}

function rested<G, P, T>(rules: Rules<G, P, T>, game: G): G {
  return rules.rest(game) === null ? game : rested(rules, rules.proceed(game));
}

export function replayed<G, P, T>(rules: Rules<G, P, T>, { start, steps }: Recording<G>): Replay<G> {
  const past: G[] = [];
  let game = structuredClone(start);
  for (const { seat, by, play } of steps) {
    if (play === TAKEN_BACK) {
      const before = past.pop();
      if (before === undefined) throw new Error('the recording takes back a move that was not made');
      game = before;
      continue;
    }
    game = rested(rules, game);
    const before = structuredClone(game);
    game = play === RELINQUISHED ? rules.relinquish(game) : rules.play(game, seat, play as P);
    if (by === 'person' && !sameCards(before, game)) past.push(before);
  }
  return { game: rested(rules, game), past };
}

export function rewound<G, P, T>(rules: Rules<G, P, T>, recording: Recording<G>): G {
  const before = replayed(rules, recording).past.at(-1);
  if (before === undefined) throw new Error('the recording has no move to take back');
  return before;
}
