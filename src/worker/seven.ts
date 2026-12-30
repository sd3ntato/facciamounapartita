import { oneOf } from '../fields.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import type { Play } from '../seven/moves.ts';
import { SETTE_E_MEZZO } from '../seven/rules.ts';
import type { Game } from '../seven/state.ts';
import type { TableView } from '../seven/table.ts';
import { RAISES } from '../game/betting.ts';
import type { Kind } from './kind.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'more':
    case 'stay': return { type: body.type };
    case 'stake': return { type: body.type, chips: oneOf(body.chips, RAISES) };
    default: throw invalid();
  }
}

export const SEVEN_KIND: Kind<Game, Play, TableView> = { name: 'sette-e-mezzo', rules: SETTE_E_MEZZO, parse, fleeting: () => false, mended: same };
