import type { AsinoName } from '../asino/cards.ts';
import { DECKS } from '../asino/cards.ts';
import type { Play } from '../asino/moves.ts';
import { ASINO, UOMO_NERO } from '../asino/rules.ts';
import type { Game } from '../asino/state.ts';
import type { TableView } from '../asino/table.ts';
import { below, oneOf } from '../fields.ts';
import { same } from '../game/common.ts';
import type { Rules } from '../game/rules.ts';
import type { Kind } from './kind.ts';

function kindOf(name: AsinoName, rules: Rules<Game, Play, TableView>): Kind<Game, Play, TableView> {
  const size = DECKS['uomo-nero'].length + DECKS.asino.length;
  const parse = (body: Record<string, unknown>): Play => {
    const type = oneOf(body.type, ['pull', 'nudge'] as const);
    return type === 'pull' ? { type, at: below(body.at, size) } : { type, card: below(body.card, size) };
  };
  return { name, rules, parse, fleeting: () => false, mended: same };
}

export const ASINO_KIND = kindOf('asino', ASINO);
export const UOMO_NERO_KIND = kindOf('uomo-nero', UOMO_NERO);
