import { FIGURES } from '../fair/figures.ts';
import type { Play } from '../fair/moves.ts';
import { MERCANTE } from '../fair/rules.ts';
import type { Game } from '../fair/state.ts';
import type { TableView } from '../fair/table.ts';
import { below, oneOf } from '../fields.ts';
import { invalid } from '../game/errors.ts';
import { RAISES } from '../stoppa/moves.ts';
import type { Kind } from './kind.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'pass': return { type: body.type };
    case 'raise': return { type: body.type, by: oneOf(body.by, RAISES) };
    case 'offer': return { type: body.type, card: below(body.card, FIGURES.length) };
    default: throw invalid();
  }
}

export const MERCANTE_KIND: Kind<Game, Play, TableView> = { name: 'mercante-in-fiera', rules: MERCANTE, parse, fleeting: () => false, mended: room => room };
