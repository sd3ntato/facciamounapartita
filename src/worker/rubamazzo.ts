import { below } from '../fields.ts';
import { same } from '../game/common.ts';
import { DECK } from '../game/neapolitan.ts';
import { MAX_SEATS } from '../game/room.ts';
import type { Play } from '../rubamazzo/moves.ts';
import { RUBAMAZZO } from '../rubamazzo/rules.ts';
import type { Game } from '../rubamazzo/state.ts';
import type { TableView } from '../rubamazzo/table.ts';
import type { Kind } from './kind.ts';
import { parse as laying } from './scopa.ts';

function parse(body: Record<string, unknown>): Play {
  if (body.type === 'steal') return { type: body.type, card: below(body.card, DECK.length), from: below(body.from, MAX_SEATS) };
  return laying(body);
}

export const RUBAMAZZO_KIND: Kind<Game, Play, TableView> = { name: 'rubamazzo', rules: RUBAMAZZO, parse, fleeting: () => false, mended: same };
