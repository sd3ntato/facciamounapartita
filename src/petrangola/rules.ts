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

const SHOWN = 4500;

export const TRENTUNO: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  unattended: game => (game.phase === 'shown' ? { ...game, last: true } : game),
  active: ({ players }, seat) => entry(players, seat, 'player').lives > 0,
  turn: ({ phase, turn }) => (phase === 'play' || phase === 'peek' ? turn : null),
  opening: () => false,
  rest: ({ phase }) => (phase === 'shown' ? SHOWN : null),
  proceed,
  relinquish: same,
  decide,
  ponder: null,
  table: tableView,
  scores: ({ players }) => players.map(({ lives }) => lives),
  fewest: false,
  seats: seatsOf('trentuno'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
