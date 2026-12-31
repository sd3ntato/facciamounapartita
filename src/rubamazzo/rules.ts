import { COMMON, same } from '../game/common.ts';
import { entry } from '../game/errors.ts';
import { foreseen, type Foresight } from '../game/foresight.ts';
import { lowestWins } from '../game/kin.ts';
import { single } from '../game/pairing.ts';
import type { Rules } from '../game/rules.ts';
import { seatsOf } from '../game/seating.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide, optionsFor } from './decide.ts';
import type { Play } from './moves.ts';
import { perform, proceed } from './play.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

const REST = 1500;

export const SIGHT: Foresight<Game, Play> = {
  worlds: 40,
  rounds: 3,
  bond: single,
  copy: game => ({ ...game, players: game.players.map(({ hand, won }) => ({ hand: [...hand], won: [...won] })), stock: [...game.stock], lying: [...game.lying] }),
  known: () => [],
  options: (game, seat) => optionsFor(tableView(game, seat), seat),
  gained: ({ players }, seat) => entry(players, seat, 'player').won.length,
};

export const RUBAMAZZO: Rules<Game, Play, TableView> = {
  ...COMMON,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  active: () => true,
  turn: ({ phase, turn }) => (phase === 'play' ? turn : null),
  opening: () => false,
  rest: ({ phase }) => (phase === 'taken' ? REST : null),
  proceed,
  relinquish: same,
  decide,
  ponder: (game, seat) => foreseen(RUBAMAZZO, SIGHT, game, seat),
  table: tableView,
  scores: ({ players }) => players.map(({ won }) => won.length),
  fewest: lowestWins('rubamazzo'),
  seats: seatsOf('rubamazzo'),
  winners: winnersOf,
  tally: tallyOver<Game>(winnersOf),
};
