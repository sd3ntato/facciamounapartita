import { COMMON, same } from '../game/common.ts';
import { lowestWins } from '../game/kin.ts';
import type { Rules } from '../game/rules.ts';
import { seatsOf } from '../game/seating.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { LOSERS } from './course.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { perform, proceed } from './play.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

const SOLD = 1800;
const DRAWN = 2200;
const AWARDED = 3000;

export const MERCANTE: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  turn: ({ phase, turn }) => (phase === 'bid' || phase === 'market' ? turn : null),
  opening: () => false,
  rest: ({ phase, drawn }) => (phase === 'sold' ? SOLD : phase === 'drawn' ? (drawn > LOSERS ? AWARDED : DRAWN) : null),
  proceed,
  relinquish: same,
  decide,
  ponder: null,
  table: tableView,
  scores: ({ players }) => players.map(({ chips }) => chips),
  fewest: lowestWins('mercante-in-fiera'),
  seats: seatsOf('mercante-in-fiera'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
