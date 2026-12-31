import { oneOf } from '../fields.ts';
import { RAISES } from '../game/betting.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import type { Play } from '../telesina/moves.ts';
import { TELESINA } from '../telesina/rules.ts';
import type { Game } from '../telesina/state.ts';
import type { TableView } from '../telesina/table.ts';
import type { Kind } from './kind.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'pass':
    case 'check':
    case 'stay': return { type: body.type };
    case 'raise': return { type: body.type, by: oneOf(body.by, RAISES) };
    default: throw invalid();
  }
}

export const TELESINA_KIND: Kind<Game, Play, TableView> = { name: 'telesina', rules: TELESINA, parse, fleeting: () => false, mended: same };
