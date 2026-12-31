import { below, list } from '../fields.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import { DECK } from '../tarocchino/cards.ts';
import { BURIED, type Play } from '../tarocchino/moves.ts';
import { TAROCCHINO } from '../tarocchino/rules.ts';
import type { Game } from '../tarocchino/state.ts';
import type { TableView } from '../tarocchino/table.ts';
import type { Kind } from './kind.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'bury': return { type: body.type, cards: list(body.cards, BURIED, card => below(card, DECK.length)) };
    case 'throw': return { type: body.type, card: below(body.card, DECK.length) };
    default: throw invalid();
  }
}

export const TAROCCHINO_KIND: Kind<Game, Play, TableView> = { name: 'tarocchino', rules: TAROCCHINO, parse, fleeting: () => false, mended: same };
