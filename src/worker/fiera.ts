import { FIGURES } from '../fair/figures.ts';
import type { Play } from '../fair/moves.ts';
import { FIERA } from '../fair/rules.ts';
import type { Game } from '../fair/state.ts';
import type { TableView } from '../fair/table.ts';
import { below, oneOf } from '../fields.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import { RAISES } from '../game/betting.ts';
import type { Kind } from './kind.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'pass': return { type: body.type };
    case 'raise': return { type: body.type, by: oneOf(body.by, RAISES) };
    case 'offer': return { type: body.type, card: below(body.card, FIGURES.length) };
    default: throw invalid();
  }
}

export const FIERA_KIND: Kind<Game, Play, TableView> = { name: 'la-fiera', rules: FIERA, parse, fleeting: () => false, mended: same };
