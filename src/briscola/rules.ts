import { COMMON, same } from '../game/common.ts';
import type { Rules } from '../game/rules.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { newGame, next, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { collect, perform } from './play.ts';
import { outcome, scoresOf } from './score.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

const REST = 2000;

export const BRISCOLA: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: (seats, _, shuffle) => newGame(seats, shuffle),
  play: perform,
  next,
  again: rematch,
  active: () => true,
  turn: game => (game.phase === 'play' ? game.turn : null),
  opening: () => false,
  rest: game => (game.phase === 'taken' ? REST : null),
  proceed: collect,
  relinquish: same,
  decide,
  table: tableView,
  scores: scoresOf,
  fewest: false,
  tally: tallyOver(game => winnersOf({ outcome: outcome(game) })),
};
