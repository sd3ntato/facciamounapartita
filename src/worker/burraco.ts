import type { Play } from '../burraco/moves.ts';
import { BURRACO_RULES } from '../burraco/rules.ts';
import type { Game } from '../burraco/state.ts';
import type { TableView } from '../burraco/table.ts';
import { invalid } from '../game/errors.ts';
import { DECK } from '../game/french.ts';
import { below, frenchCards } from './fields.ts';
import type { Kind } from './kind.ts';

const MAX_MELDS = 40;

export function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'draw': case 'take': return { type: body.type };
    case 'lay': return { type: body.type, cards: frenchCards(body.cards) };
    case 'attach': return { type: body.type, meld: below(body.meld, MAX_MELDS), cards: frenchCards(body.cards) };
    case 'discard': return { type: body.type, card: below(body.card, DECK.length) };
    default: throw invalid();
  }
}

export const BURRACO_KIND: Kind<Game, Play, TableView> = { name: 'burraco', rules: BURRACO_RULES, parse, fleeting: () => false, mended: room => room };
