import { below, oneOf } from '../fields.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import { DECK } from '../game/neapolitan.ts';
import { RAISES } from '../game/betting.ts';
import type { Play } from '../stoppa/moves.ts';
import { STOPPA } from '../stoppa/rules.ts';
import type { Game } from '../stoppa/state.ts';
import type { TableView } from '../stoppa/table.ts';
import type { Kind } from './kind.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'pass':
    case 'stay': return { type: body.type };
    case 'raise': return { type: body.type, by: oneOf(body.by, RAISES) };
    case 'open': return { type: body.type, card: below(body.card, DECK.length) };
    default: throw invalid();
  }
}

export const STOPPA_KIND: Kind<Game, Play, TableView> = { name: 'stoppa', rules: STOPPA, parse, fleeting: () => false, mended: same };
