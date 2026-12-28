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

const TAKEN = 2000;
const PASSED = 2500;

function resting({ phase }: Game): number | null {
  if (phase === 'taken') return TAKEN;
  return phase === 'passed' ? PASSED : null;
}

export const CHIAMATA: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  turn: ({ phase, turn }) => (phase === 'call' || phase === 'name' || phase === 'play' ? turn : null),
  opening: () => false,
  rest: resting,
  proceed,
  relinquish: same,
  decide,
  ponder: null,
  table: tableView,
  scores: ({ players }) => players.map(({ score }) => score),
  fewest: false,
  seats: seatsOf('briscola-in-5'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
