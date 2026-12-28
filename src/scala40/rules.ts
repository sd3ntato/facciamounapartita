import { COMMON, same } from '../game/common.ts';
import { lowestWins } from '../game/kin.ts';
import type { Rules } from '../game/rules.ts';
import { seatsOf } from '../game/seating.ts';
import { laidTurn } from '../game/laid.ts';
import { entry } from '../game/errors.ts';
import { decide } from './bot/decide.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { undo } from './draw.ts';
import type { Play } from './moves.ts';
import { perform } from './perform.ts';
import { winner } from './score.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';
import { tally } from './tally.ts';

export const SCALA40: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: (game, seat) => !entry(game.players, seat, 'player').out,
  turn: laidTurn,
  opening: game => game.phase === 'draw',
  rest: () => null,
  proceed: same,
  relinquish: game => ({ ...game.phase === 'play' && game.taken !== null ? undo(game, game.turn) : game, draft: [] }),
  decide,
  ponder: null,
  table: tableView,
  scores: game => game.players.map(({ score }) => score),
  fewest: lowestWins('scala40'),
  seats: seatsOf('scala40'),
  winners: game => {
    const champion = winner(game);
    return champion === null ? [] : [champion];
  },
  tally,
};
