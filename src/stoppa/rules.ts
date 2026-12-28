import { COMMON, same } from '../game/common.ts';
import { lowestWins } from '../game/kin.ts';
import type { Rules } from '../game/rules.ts';
import { seatsOf } from '../game/seating.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { perform, proceed } from './play.ts';
import type { Award, Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

const SHOWN = 4500;
const UNSEEN = 1800;
const STEP = 700;

function resting(award: Award | null): number {
  return award?.shown.some(cards => cards.length > 0) === true ? SHOWN : UNSEEN;
}

export const STOPPA: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  turn: ({ phase, turn }) => (phase === 'bet' || phase === 'open' ? turn : null),
  opening: () => false,
  rest: ({ phase, award }) => (phase === 'shown' ? resting(award) : phase === 'run' ? STEP : null),
  proceed,
  relinquish: same,
  decide,
  ponder: null,
  table: tableView,
  scores: ({ players }) => players.map(({ chips }) => chips),
  fewest: lowestWins('stoppa'),
  seats: seatsOf('stoppa'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
