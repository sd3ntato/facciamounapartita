import { COMMON, same } from '../game/common.ts';
import type { Rules } from '../game/rules.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { collect, perform } from './play.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

const REST = 1500;

export const SCOPA: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: (seats, _, shuffle) => newGame(seats, shuffle),
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  turn: game => (game.phase === 'play' ? game.turn : null),
  opening: () => false,
  rest: game => (game.phase === 'taken' ? REST : null),
  proceed: collect,
  relinquish: same,
  decide,
  table: tableView,
  scores: game => game.players.map(({ score }) => score),
  fewest: false,
  tally: tallyOver<Game>(winnersOf),
};
