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
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

const SETTLED = 4500;

function collecting({ phase }: Game): number | null {
  return phase === 'taken' ? TAKEN : null;
}

export const BESTIA: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  turn: ({ phase, turn }) => (phase === 'speak' || phase === 'offer' || phase === 'play' ? turn : null),
  opening: () => false,
  rest: game => (game.phase === 'settled' ? SETTLED : collecting(game)),
  proceed,
  relinquish: same,
  decide,
  ponder: (game, seat) => foreseen(ONE_DEAL, SIGHT, game, seat),
  table: tableView,
  scores: ({ players }) => players.map(({ chips }) => chips),
  fewest: false,
  seats: seatsOf('bestia'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};

const ONE_DEAL: Rules<Game, Play, TableView> = { ...BESTIA, rest: collecting };
