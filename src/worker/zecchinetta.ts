import { below, oneOf } from '../fields.ts';
import { RAISES } from '../game/betting.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import { DECK } from '../game/neapolitan.ts';
import type { Play } from '../zecchinetta/moves.ts';
import { ZECCHINETTA } from '../zecchinetta/rules.ts';
import type { Game } from '../zecchinetta/state.ts';
import type { TableView } from '../zecchinetta/table.ts';
import type { Kind } from './kind.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'pass': return { type: body.type };
    case 'stake': return { type: body.type, card: below(body.card, DECK.length), chips: oneOf(body.chips, RAISES) };
    default: throw invalid();
  }
}

export const ZECCHINETTA_KIND: Kind<Game, Play, TableView> = { name: 'zecchinetta', rules: ZECCHINETTA, parse, fleeting: () => false, mended: same };
