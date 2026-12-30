import { COMMON, same } from '../game/common.ts';
import { entry } from '../game/errors.ts';
import type { Rules } from '../game/rules.ts';
import { seatsOf } from '../game/seating.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { SCALA40 } from '../scala40/rules.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { perform } from './play.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

export const RAMINO_POKERATO: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  folded: ({ players }, seat) => entry(players, seat, 'player').standing === 'out',
  turn: ({ phase, turn }) => (phase === 'bet' || phase === 'draw' || phase === 'play' ? turn : null),
  opening: ({ phase }) => phase === 'draw',
  rest: () => null,
  proceed: same,
  relinquish: game => {
    const laid = SCALA40.relinquish(game.laid);
    return { ...game, laid, phase: game.phase === 'play' ? laid.phase : game.phase };
  },
  decide,
  ponder: null,
  table: tableView,
  scores: ({ players }) => players.map(({ chips }) => chips),
  fewest: false,
  seats: seatsOf('ramino-pokerato'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
