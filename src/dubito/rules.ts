import { COMMON, same } from '../game/common.ts';
import { lowestWins } from '../game/kin.ts';
import type { Rules } from '../game/rules.ts';
import { seatsOf } from '../game/seating.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { perform, proceed } from './play.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

const SHOWN = 3500;
const WATCHING = 3000;

export const DUBITO: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  turn: ({ phase, turn }) => (phase === 'play' ? turn : null),
  watching: WATCHING,
  opening: ({ phase, claim }) => phase === 'play' && claim !== null,
  rest: ({ phase }) => (phase === 'shown' ? SHOWN : null),
  proceed,
  relinquish: same,
  decide,
  ponder: null,
  table: tableView,
  scores: ({ players }) => players.map(({ hand }) => hand.length),
  fewest: lowestWins('dubito'),
  seats: seatsOf('dubito'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
