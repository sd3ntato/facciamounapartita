import { below } from '../fields.ts';
import { invalid } from '../game/errors.ts';
import { DECK } from '../game/neapolitan.ts';
import { type Play, RAISES } from '../stoppa/moves.ts';
import { STOPPA } from '../stoppa/rules.ts';
import type { Game } from '../stoppa/state.ts';
import type { TableView } from '../stoppa/table.ts';
import type { Kind } from './kind.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'pass':
    case 'stay': return { type: body.type };
    case 'raise': {
      const by = RAISES.find(known => known === body.by);
      if (by === undefined) throw invalid();
      return { type: body.type, by };
    }
    case 'open': return { type: body.type, card: below(body.card, DECK.length) };
    default: throw invalid();
  }
}

export const STOPPA_KIND: Kind<Game, Play, TableView> = { name: 'stoppa', rules: STOPPA, parse, fleeting: () => false, mended: room => room };
