import { below } from '../fields.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import { DECK } from '../game/french.ts';
import { fleeting } from '../game/laid.ts';
import { HAND } from '../ramino/deal.ts';
import type { Play } from '../ramino/moves.ts';
import { RAMINO } from '../ramino/rules.ts';
import type { Game } from '../scala40/state.ts';
import type { TableView } from '../scala40/table.ts';
import type { Kind } from './kind.ts';
import { laying } from './laying.ts';

const BARE = ['draw', 'take', 'undo'] as const;

export function turning(body: Record<string, unknown>, held: number): Play | null {
  const bare = BARE.find(known => known === body.type);
  if (bare !== undefined) return { type: bare };
  if (body.type === 'discard') return { type: body.type, card: below(body.card, DECK.length) };
  return laying(body, held + 1);
}

function parse(body: Record<string, unknown>): Play {
  const move = turning(body, HAND);
  if (move === null) throw invalid();
  return move;
}

export const RAMINO_KIND: Kind<Game, Play, TableView> = { name: 'ramino', rules: RAMINO, parse, fleeting, mended: same };
