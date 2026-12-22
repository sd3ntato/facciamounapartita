import { DECK } from '../game/neapolitan.ts';
import type { Play } from '../briscola/moves.ts';
import { BRISCOLA } from '../briscola/rules.ts';
import type { Game } from '../briscola/state.ts';
import type { TableView } from '../briscola/table.ts';
import { invalid } from '../game/errors.ts';
import type { Room } from '../game/room.ts';
import { below } from './fields.ts';
import type { Kind } from './kind.ts';

export function parse(body: Record<string, unknown>): Play {
  if (body.type !== 'throw') throw invalid();
  return { type: body.type, card: below(body.card, DECK.length) };
}

function mended(room: Room<Game>): Room<Game> {
  return room.game === null ? room : { ...room, game: Object.assign({ ready: [] }, room.game) };
}

export const BRISCOLA_KIND: Kind<Game, Play, TableView> = { name: 'briscola', rules: BRISCOLA, parse, fleeting: () => false, mended };
