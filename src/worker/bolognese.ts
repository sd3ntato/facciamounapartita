import { BURIED } from '../bolognese/calling.ts';
import { CONTRACTS, type Play } from '../bolognese/moves.ts';
import { BOLOGNESE } from '../bolognese/rules.ts';
import type { Game } from '../bolognese/state.ts';
import type { TableView } from '../bolognese/table.ts';
import { below, list, oneOf } from '../fields.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import { DECK } from '../tarocchino/cards.ts';
import type { Kind } from './kind.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'pass':
    case 'allow': return { type: body.type };
    case 'bid': return { type: body.type, contract: oneOf(body.contract, CONTRACTS) };
    case 'bury': return { type: body.type, cards: list(body.cards, BURIED, card => below(card, DECK.length)) };
    case 'throw': return { type: body.type, card: below(body.card, DECK.length) };
    default: throw invalid();
  }
}

export const BOLOGNESE_KIND: Kind<Game, Play, TableView> = { name: 'terziglio-bolognese', rules: BOLOGNESE, parse, fleeting: () => false, mended: same };
