import { below } from '../fields.ts';
import type { Play } from '../burraco/moves.ts';
import { BURRACO_RULES } from '../burraco/rules.ts';
import type { Game } from '../burraco/state.ts';
import type { TableView } from '../burraco/table.ts';
import { invalid } from '../game/errors.ts';
import { DECK } from '../game/french.ts';
import { fleeting } from '../game/laid.ts';
import type { Room } from '../game/room.ts';
import { frenchCards } from './fields.ts';
import type { Kind } from './kind.ts';
import { laying, MAX_MELDS } from './laying.ts';

export function parse(body: Record<string, unknown>): Play {
  const laid = laying(body, DECK.length);
  if (laid !== null) return laid;
  switch (body.type) {
    case 'draw': case 'take': return { type: body.type };
    case 'attach': return { type: body.type, meld: below(body.meld, MAX_MELDS), cards: frenchCards(body.cards) };
    case 'discard': return { type: body.type, card: below(body.card, DECK.length) };
    default: throw invalid();
  }
}

function mended(room: Room<Game>): Room<Game> {
  return room.game !== null && !('owners' in room.game) ? { ...room, game: null } : room;
}

export const BURRACO_KIND: Kind<Game, Play, TableView> = { name: 'burraco', rules: BURRACO_RULES, parse, fleeting, mended };
