import type { Play } from '../cucu/moves.ts';
import { CUCU } from '../cucu/rules.ts';
import type { Game } from '../cucu/state.ts';
import type { TableView } from '../cucu/table.ts';
import { oneOf } from '../fields.ts';
import { same } from '../game/common.ts';
import type { Kind } from './kind.ts';

function parse(body: Record<string, unknown>): Play {
  return { type: oneOf(body.type, ['hold', 'trade'] as const) };
}

export const CUCU_KIND: Kind<Game, Play, TableView> = { name: 'cucu', rules: CUCU, parse, fleeting: () => false, mended: same };
