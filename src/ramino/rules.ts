import { lowestWins } from '../game/kin.ts';
import type { Rules } from '../game/rules.ts';
import { seatsOf } from '../game/seating.ts';
import { SCALA40 } from '../scala40/rules.ts';
import type { Game } from '../scala40/state.ts';
import type { TableView } from '../scala40/table.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { perform } from './perform.ts';
import { tableView } from './table.ts';

export const RAMINO: Rules<Game, Play, TableView> = {
  ...SCALA40,
  begin: newGame,
  play: perform,
  next: nextHand,
  again: rematch,
  decide,
  ponder: null,
  table: tableView,
  fewest: lowestWins('ramino'),
  seats: seatsOf('ramino'),
};
