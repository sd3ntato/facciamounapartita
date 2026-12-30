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

const SETTLED = 4500;

export const SETTE_E_MEZZO: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: ({ phase, players }, seat) => {
    const { chips, standing } = entry(players, seat, 'player');
    return phase === 'settled' || phase === 'scored' || phase === 'over' ? chips > 0 : standing !== 'absent';
  },
  unattended: game => (game.phase === 'settled' ? { ...game, last: true } : game),
  turn: ({ phase, turn }) => (phase === 'stake' || phase === 'draw' || phase === 'bank' ? turn : null),
  opening: () => false,
  rest: ({ phase }) => (phase === 'settled' ? SETTLED : null),
  proceed,
  relinquish: same,
  decide,
  ponder: null,
  table: tableView,
  scores: ({ players }) => players.map(({ chips }) => chips),
  fewest: false,
  seats: seatsOf('sette-e-mezzo'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
