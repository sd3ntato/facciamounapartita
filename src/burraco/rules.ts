import type { Rules } from '../game/rules.ts';
import { tallyWinners } from '../game/tally.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { perform } from './play.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

function same(game: Game): Game {
  return game;
}

export const BURRACO_RULES: Rules<Game, Play, TableView> = {
  begin: newGame,
  play: perform,
  next: nextHand,
  agree: (game, seat) => ({ ...game, ready: [...game.ready.filter(other => other !== seat), seat] }),
  agreed: (game, seat) => game.ready.includes(seat),
  again: rematch,
  over: game => game.phase === 'over',
  active: () => true,
  turn: game => (game.phase === 'draw' || game.phase === 'play' ? game.turn : null),
  rest: () => null,
  proceed: same,
  unattended: game => (game.phase === 'scored' ? { ...game, phase: 'over' } : game),
  relinquish: same,
  decide,
  table: tableView,
  tally: tallyWinners,
};
