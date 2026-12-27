import { below } from '../fields.ts';
import { DECK } from '../game/french.ts';
import { invalid } from '../game/errors.ts';
import { token } from '../game/random.ts';
import type { Room } from '../game/room.ts';
import { fleeting } from '../game/laid.ts';
import { HAND } from '../scala40/deal.ts';
import type { Play } from '../scala40/moves.ts';
import { SCALA40 } from '../scala40/rules.ts';
import type { Game } from '../scala40/state.ts';
import type { TableView } from '../scala40/table.ts';
import { frenchCards } from './fields.ts';
import type { Kind } from './kind.ts';
import { laying, MAX_MELDS } from './laying.ts';

const BARE = ['draw', 'take', 'undo'] as const;

export function parse(body: Record<string, unknown>): Play {
  const type = body.type;
  const bare = BARE.find(known => known === type);
  if (bare !== undefined) return { type: bare };
  const laid = laying(body, HAND + 1);
  if (laid !== null) return laid;
  if (type === 'attach') return { type, meld: below(body.meld, MAX_MELDS), cards: frenchCards(body.cards) };
  if (type === 'swap') return { type, meld: below(body.meld, MAX_MELDS), card: below(body.card, DECK.length) };
  if (type === 'discard') return { type, card: below(body.card, DECK.length) };
  throw invalid();
}

function whole(game: Game): Game {
  const taken = game.taken === null ? null : { ...game.taken, before: whole(game.taken.before) };
  return Object.assign({ ready: [], quick: false, seed: token() }, game, { places: Object.values(game.places), taken });
}

function mended(room: Room<Game>): Room<Game> {
  return room.game === null ? room : { ...room, game: whole(room.game) };
}

export const SCALA40_KIND: Kind<Game, Play, TableView> = { name: 'scala40', rules: SCALA40, parse, fleeting, mended };
