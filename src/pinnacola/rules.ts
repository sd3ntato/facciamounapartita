import { COMMON, same } from '../game/common.ts';
import { laidTurn } from '../game/laid.ts';
import type { Rules } from '../game/rules.ts';
import { seatsOf } from '../game/seating.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { perform } from './play.ts';
import { scoresOf } from './score.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

export const PINNACOLA_RULES: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  turn: laidTurn,
  opening: game => game.phase === 'draw',
  rest: () => null,
  proceed: same,
  relinquish: game => ({ ...game.before ?? game, draft: [] }),
  decide,
  ponder: null,
  table: tableView,
  scores: scoresOf,
  fewest: false,
  seats: seatsOf('pinnacola'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
