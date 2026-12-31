import { COMMON, same } from '../game/common.ts';
import { entry } from '../game/errors.ts';
import type { Rules } from '../game/rules.ts';
import { seatsOf } from '../game/seating.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { perform, proceed } from './play.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

const TURNING = 1700;
const SETTLED = 4000;

export const ZECCHINETTA: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  unattended: game => ({ ...game, last: true }),
  active: ({ players, lanes }, seat) => entry(players, seat, 'player').chips > 0 || lanes.some(({ bets }) => entry(bets, seat, 'bet') > 0),
  turn: ({ phase, turn }) => (phase === 'stake' ? turn : null),
  opening: () => false,
  rest: ({ phase }) => (phase === 'turning' ? TURNING : phase === 'settled' ? SETTLED : null),
  proceed,
  relinquish: same,
  decide,
  ponder: null,
  table: tableView,
  scores: ({ players }) => players.map(({ chips }) => chips),
  fewest: false,
  seats: seatsOf('zecchinetta'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
