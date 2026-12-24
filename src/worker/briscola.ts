import type { Play } from '../briscola/moves.ts';
import { BRISCOLA } from '../briscola/rules.ts';
import type { Game } from '../briscola/state.ts';
import type { TableView } from '../briscola/table.ts';
import type { Room } from '../game/room.ts';
import type { Kind } from './kind.ts';
import { throwing } from './throwing.ts';

function mended(room: Room<Game>): Room<Game> {
  return room.game === null ? room : { ...room, game: Object.assign({ ready: [] }, room.game) };
}

export const BRISCOLA_KIND: Kind<Game, Play, TableView> = { name: 'briscola', rules: BRISCOLA, parse: throwing, fleeting: () => false, mended };
