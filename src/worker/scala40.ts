import { DECK } from '../scala40/cards.ts';
import { HAND } from '../scala40/deal.ts';
import { invalid } from '../game/errors.ts';
import type { Room } from '../game/room.ts';
import { fleeting, type Play } from '../scala40/moves.ts';
import { SCALA40 } from '../scala40/rules.ts';
import type { Draft, Game } from '../scala40/state.ts';
import type { TableView } from '../scala40/table.ts';
import { below, flag, list, place, record } from './fields.ts';
import type { Kind } from './kind.ts';

const MAX_GROUPS = HAND + 1;
const MAX_MELDS = 200;
const MAX_KEY = 1_000_000;
const BARE = ['draw', 'take', 'undo'] as const;

function cards(value: unknown): number[] {
  return list(value, DECK.length, entry => below(entry, DECK.length));
}

function draft(value: unknown): Draft {
  const body = record(value);
  return { key: below(body.key, MAX_KEY), cards: cards(body.cards), at: place(body.at) };
}

export function parse(body: Record<string, unknown>): Play {
  const type = body.type;
  const bare = BARE.find(known => known === type);
  if (bare !== undefined) return { type: bare };
  if (type === 'stage') return { type, groups: list(body.groups, MAX_GROUPS, draft), live: flag(body.live) };
  if (type === 'place') return { type, meld: below(body.meld, MAX_MELDS), at: place(body.at), live: flag(body.live) };
  if (type === 'attach') return { type, meld: below(body.meld, MAX_MELDS), cards: cards(body.cards) };
  if (type === 'swap') return { type, meld: below(body.meld, MAX_MELDS), card: below(body.card, DECK.length) };
  if (type === 'discard') return { type, card: below(body.card, DECK.length) };
  throw invalid();
}

function mended(room: Room<Game>): Room<Game> {
  return room.game === null ? room : { ...room, game: { ...room.game, places: Object.values(room.game.places) } };
}

export const SCALA40_KIND: Kind<Game, Play, TableView> = { name: 'scala40', rules: SCALA40, parse, fleeting, mended };
