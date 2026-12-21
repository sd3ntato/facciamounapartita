import { DECK } from '../game/cards.ts';
import { invalid } from '../game/errors.ts';
import type { Inbound } from '../protocol.ts';
import { below, cards, draft, list, place, pointer, record } from './fields.ts';
import { name, secret, session } from './seating.ts';

const MAX_GROUPS = 6;
const MAX_MELDS = 200;
const BARE = ['start', 'draw', 'take', 'undo', 'next'] as const;

function bare(type: unknown): type is (typeof BARE)[number] {
  return BARE.some(entry => entry === type);
}

export function command(text: string): Inbound {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw invalid();
  }
  const body = record(parsed);
  const type = body.type;
  if (bare(type)) return { type };
  if (type === 'cursor') return { type, pointer: pointer(body.pointer) };
  if (type === 'join') return { type, name: name(body.name), session: session(body.session) };
  if (type === 'resume') return { type, token: secret(body.token), session: session(body.session) };
  if (type === 'stage') return { type, groups: list(body.groups, MAX_GROUPS, draft) };
  if (type === 'place') return { type, meld: below(body.meld, MAX_MELDS), at: place(body.at) };
  if (type === 'attach') return { type, meld: below(body.meld, MAX_MELDS), cards: cards(body.cards) };
  if (type === 'swap') return { type, meld: below(body.meld, MAX_MELDS), card: below(body.card, DECK.length) };
  if (type === 'discard') return { type, card: below(body.card, DECK.length) };
  throw invalid();
}
