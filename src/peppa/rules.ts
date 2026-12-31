import { COMMON, same } from '../game/common.ts';
import { foreseen } from '../game/foresight.ts';
import type { Rules } from '../game/rules.ts';
import { seatsOf } from '../game/seating.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { TAKEN } from '../tressette/rules.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import { SIGHT } from './foresee.ts';
import type { Play } from './moves.ts';
import { collect, perform, waitingIn } from './play.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

export const PEPPA_TENCIA: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  turn: game => (game.phase === 'give' ? waitingIn(game) : game.phase === 'play' ? game.turn : null),
  opening: () => false,
  rest: game => (game.phase === 'taken' ? TAKEN : null),
  proceed: collect,
  relinquish: same,
  decide,
  ponder: (game, seat) => foreseen(PEPPA_TENCIA, SIGHT, game, seat),
  table: tableView,
  scores: game => game.players.map(({ score }) => score),
  fewest: true,
  seats: seatsOf('peppa-tencia'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
