import { DECK } from '../game/cards.ts';
import { HAND } from '../game/deal.ts';
import { invalid } from '../game/errors.ts';
import { MAX_SEATS } from '../game/room.ts';
import type { Inbound } from '../protocol.ts';
import { below, cards, draft, flag, list, place, pointer, record } from './fields.ts';
import { name, secret, session } from './seating.ts';

const MAX_GROUPS = HAND + 1;
const MAX_MELDS = 200;
const BARE = ['bot', 'start', 'draw', 'take', 'undo', 'next'] as const;

function bare(type: unknown): type is (typeof BARE)[number] {
  return BARE.some(entry => entry === type);
}

export function parsed(text: string, failure: () => Error): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw failure();
  }
}

export function command(text: string): Inbound {
  const body = record(parsed(text, invalid));
  const type = body.type;
  if (bare(type)) return { type };
  if (type === 'cursor') return { type, pointer: pointer(body.pointer) };
  if (type === 'join') return { type, name: name(body.name), session: session(body.session) };
  if (type === 'resume') return { type, token: secret(body.token), session: session(body.session) };
  if (type === 'stage') return { type, groups: list(body.groups, MAX_GROUPS, draft), live: flag(body.live) };
  if (type === 'place') return { type, meld: below(body.meld, MAX_MELDS), at: place(body.at), live: flag(body.live) };
  if (type === 'attach') return { type, meld: below(body.meld, MAX_MELDS), cards: cards(body.cards) };
  if (type === 'swap') return { type, meld: below(body.meld, MAX_MELDS), card: below(body.card, DECK.length) };
  if (type === 'dismiss') return { type, seat: below(body.seat, MAX_SEATS) };
  if (type === 'discard') return { type, card: below(body.card, DECK.length) };
  throw invalid();
}
