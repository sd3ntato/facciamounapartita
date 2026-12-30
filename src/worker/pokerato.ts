import { oneOf } from '../fields.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import { fleeting } from '../game/laid.ts';
import type { Play } from '../pokerato/moves.ts';
import { RAMINO_POKERATO } from '../pokerato/rules.ts';
import type { Game } from '../pokerato/state.ts';
import type { TableView } from '../pokerato/table.ts';
import { HAND } from '../ramino/deal.ts';
import { RAISES } from '../game/betting.ts';
import type { Kind } from './kind.ts';
import { turning } from './ramino.ts';

function parse(body: Record<string, unknown>): Play {
  if (body.type === 'pass' || body.type === 'stay') return { type: body.type };
  if (body.type === 'raise') return { type: body.type, by: oneOf(body.by, RAISES) };
  const move = turning(body, HAND);
  if (move === null) throw invalid();
  return move;
}

export const POKERATO_KIND: Kind<Game, Play, TableView> = { name: 'ramino-pokerato', rules: RAMINO_POKERATO, parse, fleeting, mended: same };
