import type { Play } from '../belote/moves.ts';
import { BELOTE_RULES } from '../belote/rules.ts';
import type { Game } from '../belote/state.ts';
import type { TableView } from '../belote/table.ts';
import { below, oneOf } from '../fields.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import { PLAIN_DECK, SUITS } from '../game/french.ts';
import type { Kind } from './kind.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'pass': return { type: body.type };
    case 'accept': return { type: body.type, suit: oneOf(body.suit, SUITS) };
    case 'throw': return { type: body.type, card: below(body.card, PLAIN_DECK.length) };
    default: throw invalid();
  }
}

export const BELOTE_KIND: Kind<Game, Play, TableView> = { name: 'belote', rules: BELOTE_RULES, parse, fleeting: () => false, mended: same };
