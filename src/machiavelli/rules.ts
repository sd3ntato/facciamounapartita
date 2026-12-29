import { COMMON, same } from '../game/common.ts';
import { lowestWins } from '../game/kin.ts';
import type { Rules } from '../game/rules.ts';
import { alike } from '../game/advice.ts';
import { entry } from '../game/errors.ts';
import { seatsOf } from '../game/seating.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide, ponder } from './decide.ts';
import type { Play } from './moves.ts';
import { perform } from './play.ts';
import { scoresOf } from './score.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

export const MACHIAVELLI_RULES: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  turn: ({ phase, turn }) => (phase === 'play' ? turn : null),
  opening: ({ draft, settled }) => draft.length === settled.length && draft.every((group, index) => alike(group, entry(settled, index, 'group'))),
  rest: () => null,
  proceed: same,
  relinquish: game => ({ ...game, draft: game.settled }),
  decide,
  ponder: (game, seat) => ponder(tableView(game, seat), seat, game.players.map((_, other) => other)),
  table: tableView,
  scores: scoresOf,
  fewest: lowestWins('machiavelli'),
  seats: seatsOf('machiavelli'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
