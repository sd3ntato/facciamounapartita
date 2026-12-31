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
import { perform, proceed } from './play.ts';
import type { Game, Phase } from './state.ts';
import { type TableView, tableView } from './table.ts';

const RESTS: Readonly<Partial<Record<Phase, number>>> = { passed: 2500, taken: TAKEN };

export const BELOTE_RULES: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  turn: ({ phase, turn }) => (phase === 'accept' || phase === 'play' ? turn : null),
  opening: () => false,
  rest: ({ phase }) => RESTS[phase] ?? null,
  proceed,
  relinquish: same,
  decide,
  ponder: (game, seat) => (game.phase === 'accept' ? decide(tableView(game, seat), seat) : foreseen(BELOTE_RULES, SIGHT, game, seat)),
  table: tableView,
  scores: ({ players }) => players.map(({ score }) => score),
  fewest: false,
  seats: seatsOf('belote'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
