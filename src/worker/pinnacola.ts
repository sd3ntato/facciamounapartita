import { below } from '../fields.ts';
import { same } from '../game/common.ts';
import { invalid } from '../game/errors.ts';
import { CARDS } from '../game/french.ts';
import { fleeting } from '../game/laid.ts';
import type { Play } from '../pinnacola/moves.ts';
import { PINELLA_RULES, PINNACOLA_RULES } from '../pinnacola/rules.ts';
import type { Game } from '../pinnacola/state.ts';
import type { TableView } from '../pinnacola/table.ts';
import { frenchCards } from './fields.ts';
import type { Kind } from './kind.ts';
import { laying, MAX_MELDS } from './laying.ts';

function parse(body: Record<string, unknown>): Play {
  const laid = laying(body, CARDS.length);
  if (laid !== null) return laid;
  switch (body.type) {
    case 'draw': case 'undo': return { type: body.type };
    case 'attach': return { type: body.type, meld: below(body.meld, MAX_MELDS), cards: frenchCards(body.cards) };
    case 'swap': return { type: body.type, meld: below(body.meld, MAX_MELDS), card: below(body.card, CARDS.length) };
    case 'take': case 'discard': return { type: body.type, card: below(body.card, CARDS.length) };
    default: throw invalid();
  }
}

export const PINNACOLA_KIND: Kind<Game, Play, TableView> = { name: 'pinnacola', rules: PINNACOLA_RULES, parse, fleeting, mended: same };

export const PINELLA_KIND: Kind<Game, Play, TableView> = { name: 'pinella', rules: PINELLA_RULES, parse, fleeting, mended: same };
