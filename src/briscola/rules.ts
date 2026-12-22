import type { Rules } from '../game/rules.ts';
import { newGame, next, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { collect, perform } from './play.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';
import { tally } from './tally.ts';

function same(game: Game): Game {
  return game;
}

export const BRISCOLA: Rules<Game, Play, TableView> = {
  begin: newGame,
  play: perform,
  next,
  agree: (game, seat) => ({ ...game, ready: [...game.ready.filter(other => other !== seat), seat] }),
  agreed: (game, seat) => game.ready.includes(seat),
  again: rematch,
  over: game => game.phase === 'over',
  active: () => true,
  turn: game => (game.phase === 'play' ? game.turn : null),
  resting: game => game.phase === 'taken',
  proceed: collect,
  unattended: same,
  relinquish: same,
  decide,
  table: tableView,
  tally,
};
