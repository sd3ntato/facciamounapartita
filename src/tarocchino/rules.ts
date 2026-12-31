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
import { collect, perform } from './play.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

export const TAROCCHINO: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  turn: ({ phase, turn }) => (phase === 'bury' || phase === 'play' ? turn : null),
  opening: () => false,
  rest: ({ phase }) => (phase === 'taken' ? TAKEN : null),
  proceed: collect,
  relinquish: same,
  decide,
  ponder: (game, seat) => foreseen(TAROCCHINO, SIGHT, game, seat),
  table: tableView,
  scores: ({ players }) => players.map(({ score }) => score),
  fewest: false,
  seats: seatsOf('tarocchino'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
