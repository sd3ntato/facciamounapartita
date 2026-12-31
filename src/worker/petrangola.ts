import { below, list } from '../fields.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import { DECK } from '../game/neapolitan.ts';
import { HAND, type Play } from '../petrangola/moves.ts';
import { TRENTUNO } from '../petrangola/rules.ts';
import type { Game } from '../petrangola/state.ts';
import type { TableView } from '../petrangola/table.ts';
import type { Kind } from './kind.ts';

function cards(value: unknown): number[] {
  return list(value, HAND, id => below(id, DECK.length));
}

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'keep':
    case 'switch':
    case 'knock':
    case 'rest': return { type: body.type };
    case 'barter': return { type: body.type, cards: cards(body.cards), take: cards(body.take) };
    default: throw invalid();
  }
}

export const TRENTUNO_KIND: Kind<Game, Play, TableView> = { name: 'trentuno', rules: TRENTUNO, parse, fleeting: () => false, mended: same };
