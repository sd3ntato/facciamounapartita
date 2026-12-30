import { DECK } from '../dubito/cards.ts';
import { MOST, type Play } from '../dubito/moves.ts';
import { DUBITO } from '../dubito/rules.ts';
import type { Game } from '../dubito/state.ts';
import type { TableView } from '../dubito/table.ts';
import { below, list } from '../fields.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import { KING } from '../game/french.ts';
import type { Kind } from './kind.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'doubt': return { type: body.type, rank: below(body.rank, KING + 1) };
    case 'claim': return { type: body.type, cards: list(body.cards, MOST, card => below(card, DECK.length)) };
    default: throw invalid();
  }
}

export const DUBITO_KIND: Kind<Game, Play, TableView> = { name: 'dubito', rules: DUBITO, parse, fleeting: () => false, mended: same };
