import { below, list } from '../fields.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import { PLAIN_DECK } from '../game/french.ts';
import { GIVEN, type Play } from '../peppa/moves.ts';
import { PEPPA_TENCIA } from '../peppa/rules.ts';
import type { Game } from '../peppa/state.ts';
import type { TableView } from '../peppa/table.ts';
import type { Kind } from './kind.ts';

const SIZE = PLAIN_DECK.length;

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'give': return { type: body.type, cards: list(body.cards, GIVEN, card => below(card, SIZE)) };
    case 'throw': return { type: body.type, card: below(body.card, SIZE) };
    default: throw invalid();
  }
}

export const PEPPA_KIND: Kind<Game, Play, TableView> = { name: 'peppa-tencia', rules: PEPPA_TENCIA, parse, fleeting: () => false, mended: same };
