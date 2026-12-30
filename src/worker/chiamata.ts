import { LADDER } from '../chiamata/calling.ts';
import { type Play, RAISES } from '../chiamata/moves.ts';
import { CHIAMATA } from '../chiamata/rules.ts';
import type { Game } from '../chiamata/state.ts';
import type { TableView } from '../chiamata/table.ts';
import { oneOf } from '../fields.ts';
import { same } from '../game/common.ts';
import { SUITS } from '../game/neapolitan.ts';
import type { Kind } from './kind.ts';
import { throwing } from './throwing.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'pass': return { type: body.type };
    case 'call': return { type: body.type, rank: oneOf(body.rank, LADDER) };
    case 'raise': return { type: body.type, by: oneOf(body.by, RAISES) };
    case 'name': return { type: body.type, suit: oneOf(body.suit, SUITS) };
    default: return throwing(body);
  }
}

export const CHIAMATA_KIND: Kind<Game, Play, TableView> = { name: 'briscola-in-5', rules: CHIAMATA, parse, fleeting: () => false, mended: same };
