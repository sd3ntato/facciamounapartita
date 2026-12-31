import type { Play } from '../burraco/moves.ts';
import { BURRACO_RULES } from '../burraco/rules.ts';
import type { Game } from '../burraco/state.ts';
import type { TableView } from '../burraco/table.ts';
import { fleeting } from '../game/laid.ts';
import type { Room } from '../game/room.ts';
import type { Kind } from './kind.ts';
import { collecting } from './laying.ts';

function mended(room: Room<Game>): Room<Game> {
  return room.game === null ? room : { ...room, game: Object.assign({ alone: null }, room.game) };
}

export const BURRACO_KIND: Kind<Game, Play, TableView> = { name: 'burraco', rules: BURRACO_RULES, parse: collecting, fleeting, mended };
