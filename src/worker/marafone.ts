import { below, oneOf } from '../fields.ts';
import { same } from '../game/common.ts';
import { DECK, SUITS } from '../game/neapolitan.ts';
import { type Play, WORDS } from '../marafone/moves.ts';
import { MARAFONE } from '../marafone/rules.ts';
import type { Game } from '../marafone/state.ts';
import type { TableView } from '../marafone/table.ts';
import type { Kind } from './kind.ts';
import { throwing } from './throwing.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'name': return { type: body.type, suit: oneOf(body.suit, SUITS) };
    case 'lead': return { type: body.type, card: below(body.card, DECK.length), word: oneOf(body.word, WORDS) };
    default: return throwing(body);
  }
}

export const MARAFONE_KIND: Kind<Game, Play, TableView> = { name: 'marafone', rules: MARAFONE, parse, fleeting: () => false, mended: same };
