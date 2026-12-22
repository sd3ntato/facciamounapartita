import { COMMON, same } from '../game/common.ts';
import type { Rules } from '../game/rules.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { perform } from './play.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

export const BURRACO_RULES: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  turn: game => (game.phase === 'draw' || game.phase === 'play' ? game.turn : null),
  opening: game => game.phase === 'draw',
  rest: () => null,
  proceed: same,
  relinquish: game => ({ ...game, draft: [] }),
  decide,
  table: tableView,
  tally: tallyOver<Game>(winnersOf),
};
