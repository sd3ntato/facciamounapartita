import { below, list } from '../fields.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import { DECK } from '../game/neapolitan.ts';
import type { Room } from '../game/room.ts';
import type { Play } from '../scopa/moves.ts';
import { ASSO, CIRULLA, QUINDICI, SCOPA, SCOPONE } from '../scopa/rules.ts';
import type { Game } from '../scopa/state.ts';
import type { TableView } from '../scopa/table.ts';
import type { Kind } from './kind.ts';

export function parse(body: Record<string, unknown>): Play {
  if (body.type !== 'lay') throw invalid();
  return { type: body.type, card: below(body.card, DECK.length), take: list(body.take, DECK.length, id => below(id, DECK.length)) };
}

function mended(room: Room<Game>): Room<Game> {
  const { game } = room;
  if (game === null) return room;
  const players = game.players.map(player => Object.assign({ bonus: 0, shown: false }, player));
  return { ...room, game: { ...Object.assign({ quick: false, matta: [], call: null }, game), players } };
}

export const SCOPA_KIND: Kind<Game, Play, TableView> = { name: 'scopa', rules: SCOPA, parse, fleeting: () => false, mended };

export const ASSO_KIND: Kind<Game, Play, TableView> = { name: 'asso-piglia-tutto', rules: ASSO, parse, fleeting: () => false, mended };

export const SCOPONE_KIND: Kind<Game, Play, TableView> = { name: 'scopone-scientifico', rules: SCOPONE, parse, fleeting: () => false, mended };

export const CIRULLA_KIND: Kind<Game, Play, TableView> = { name: 'cirulla', rules: CIRULLA, parse, fleeting: () => false, mended: same };

export const QUINDICI_KIND: Kind<Game, Play, TableView> = { name: 'scopa-a-15', rules: QUINDICI, parse, fleeting: () => false, mended: same };
