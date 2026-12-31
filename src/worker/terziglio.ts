import { below, list, oneOf } from '../fields.ts';
import { same } from '../game/common.ts';
import { DECK } from '../game/neapolitan.ts';
import { BURIED } from '../terziglio/calling.ts';
import { CONTRACTS, type Play } from '../terziglio/moves.ts';
import { TERZIGLIO } from '../terziglio/rules.ts';
import type { Game } from '../terziglio/state.ts';
import type { TableView } from '../terziglio/table.ts';
import type { Kind } from './kind.ts';
import { throwing } from './throwing.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'pass': return { type: body.type };
    case 'bid': return { type: body.type, contract: oneOf(body.contract, CONTRACTS) };
    case 'ask':
    case 'repay': return { type: body.type, card: below(body.card, DECK.length) };
    case 'bury': return { type: body.type, cards: list(body.cards, BURIED, card => below(card, DECK.length)) };
    default: return throwing(body);
  }
}

export const TERZIGLIO_KIND: Kind<Game, Play, TableView> = { name: 'terziglio', rules: TERZIGLIO, parse, fleeting: () => false, mended: same };
