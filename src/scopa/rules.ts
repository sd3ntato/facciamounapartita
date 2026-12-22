import type { Rules } from '../game/rules.ts';
import { tallyWinners } from '../game/tally.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { collect, perform } from './play.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

const REST = 1500;

export const SCOPA: Rules<Game, Play, TableView> = {
  begin: newGame,
  play: perform,
  next: nextHand,
  agree: (game, seat) => ({ ...game, ready: [...game.ready.filter(other => other !== seat), seat] }),
  agreed: (game, seat) => game.ready.includes(seat),
  again: rematch,
  over: game => game.phase === 'over',
  active: () => true,
  turn: game => (game.phase === 'play' ? game.turn : null),
  rest: game => (game.phase === 'taken' ? REST : null),
  proceed: collect,
  unattended: game => (game.phase === 'scored' ? { ...game, phase: 'over' } : game),
  relinquish: game => game,
  decide,
  table: tableView,
  tally: tallyWinners,
};
