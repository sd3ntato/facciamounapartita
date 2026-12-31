import { entry } from './errors.ts';
import type { Hander, Recording } from './recording.ts';
import { RELINQUISHED, TAKEN_BACK } from './recording.ts';
import type { Rules } from './rules.ts';
import { sameCards } from './steps.ts';

export interface Moment<Game> {
  readonly game: Game;
  readonly seat: number;
  readonly by: Hander;
  readonly play: unknown;
}

export interface Line<Game> {
  readonly moments: readonly Moment<Game>[];
  readonly undoable: readonly number[];
  readonly end: Game;
}

export function rested<G, P, T>(rules: Rules<G, P, T>, game: G): G {
  return rules.rest(game) === null ? game : rested(rules, rules.proceed(game));
}

export function playedOn<G, P, T>(rules: Rules<G, P, T>, game: G, seat: number, play: unknown): G {
  return play === RELINQUISHED ? rules.relinquish(game) : rules.play(game, seat, play as P);
}

export function lineOf<G, P, T>(rules: Rules<G, P, T>, { start, steps }: Recording<G>): Line<G> {
  const moments: Moment<G>[] = [];
  const undoable: number[] = [];
  let game = structuredClone(start);
  for (const { seat, by, play } of steps) {
    if (play === TAKEN_BACK) {
      const from = undoable.pop();
      const back = from === undefined ? undefined : moments[from];
      if (from === undefined || back === undefined) throw new Error('the recording takes back a move that was not made');
      moments.length = from;
      game = structuredClone(back.game);
      continue;
    }
    game = rested(rules, game);
    const before = structuredClone(game);
    game = playedOn(rules, game, seat, play);
    if (by === 'person' && !sameCards(before, game)) undoable.push(moments.length);
    moments.push({ game: before, seat, by, play });
  }
  return { moments, undoable, end: rested(rules, game) };
}

export function rewound<G, P, T>(rules: Rules<G, P, T>, recording: Recording<G>): G {
  const { moments, undoable } = lineOf(rules, recording);
  const last = undoable.at(-1);
  if (last === undefined) throw new Error('the recording has no move to take back');
  return entry(moments, last, 'moment').game;
}
