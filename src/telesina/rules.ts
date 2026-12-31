import { COMMON, same } from '../game/common.ts';
import type { Rules } from '../game/rules.ts';
import { seatsOf } from '../game/seating.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { perform, proceed } from './play.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

const GATHER = 1300;
const COMPARED = 5000;
const UNSEEN = 1800;

export const TELESINA: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  turn: ({ phase, turn }) => (phase === 'bet' ? turn : null),
  opening: () => false,
  rest: ({ phase, award }) => (phase === 'gather' ? GATHER : phase === 'shown' ? (award?.compared === true ? COMPARED : UNSEEN) : null),
  proceed,
  relinquish: same,
  decide,
  ponder: null,
  table: tableView,
  scores: ({ players }) => players.map(({ chips }) => chips),
  fewest: false,
  seats: seatsOf('telesina'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
