import { below, list } from '../fields.ts';
import { invalid } from '../game/errors.ts';
import { DECK } from '../game/neapolitan.ts';
import type { Room } from '../game/room.ts';
import type { Play } from '../scopa/moves.ts';
import { ASSO, SCOPA, SCOPONE } from '../scopa/rules.ts';
import type { Game } from '../scopa/state.ts';
import type { TableView } from '../scopa/table.ts';
import type { Kind } from './kind.ts';

export function parse(body: Record<string, unknown>): Play {
  if (body.type !== 'lay') throw invalid();
  return { type: body.type, card: below(body.card, DECK.length), take: list(body.take, DECK.length, id => below(id, DECK.length)) };
}

function mended(room: Room<Game>): Room<Game> {
  return room.game === null ? room : { ...room, game: Object.assign({ quick: false }, room.game) };
}

export const SCOPA_KIND: Kind<Game, Play, TableView> = { name: 'scopa', rules: SCOPA, parse, fleeting: () => false, mended };

export const ASSO_KIND: Kind<Game, Play, TableView> = { name: 'asso-piglia-tutto', rules: ASSO, parse, fleeting: () => false, mended: room => room };

export const SCOPONE_KIND: Kind<Game, Play, TableView> = { name: 'scopone-scientifico', rules: SCOPONE, parse, fleeting: () => false, mended: room => room };
