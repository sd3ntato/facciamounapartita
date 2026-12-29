import { invalid } from '../game/errors.ts';
import { DECK } from '../game/french.ts';
import { fleeting } from '../game/laid.ts';
import { same } from '../game/common.ts';
import type { Play } from '../machiavelli/moves.ts';
import { MACHIAVELLI_RULES } from '../machiavelli/rules.ts';
import type { Game } from '../machiavelli/state.ts';
import type { TableView } from '../machiavelli/table.ts';
import type { Kind } from './kind.ts';
import { laying } from './laying.ts';

export function parse(body: Record<string, unknown>): Play {
  const laid = laying(body, DECK.length);
  if (laid?.type === 'stage') return laid;
  if (body.type === 'draw' || body.type === 'done') return { type: body.type };
  throw invalid();
}

export const MACHIAVELLI_KIND: Kind<Game, Play, TableView> = { name: 'machiavelli', rules: MACHIAVELLI_RULES, parse, fleeting, mended: same };
