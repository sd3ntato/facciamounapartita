import { below, flag, list, record } from '../fields.ts';
import { invalid } from '../game/errors.ts';
import { DECK } from '../game/french.ts';
import type { Draft, Laying } from '../game/laid.ts';
import { frenchCards, place } from './fields.ts';

const MAX_KEY = 1_000_000;
export const MAX_MELDS = 200;

function draft(value: unknown): Draft {
  const body = record(value);
  return { key: below(body.key, MAX_KEY), cards: frenchCards(body.cards), at: place(body.at) };
}

export function laying(body: Record<string, unknown>, mostGroups: number): Laying | null {
  if (body.type === 'stage') return { type: body.type, groups: list(body.groups, mostGroups, draft), live: flag(body.live) };
  if (body.type === 'place') return { type: body.type, meld: below(body.meld, MAX_MELDS), at: place(body.at), live: flag(body.live) };
  return null;
}

export type Collecting =
  | { readonly type: 'draw' | 'take' }
  | Laying
  | { readonly type: 'attach'; readonly meld: number; readonly cards: readonly number[] }
  | { readonly type: 'discard'; readonly card: number };

export function collecting(body: Record<string, unknown>): Collecting {
  const laid = laying(body, DECK.length);
  if (laid !== null) return laid;
  switch (body.type) {
    case 'draw': case 'take': return { type: body.type };
    case 'attach': return { type: body.type, meld: below(body.meld, MAX_MELDS), cards: frenchCards(body.cards) };
    case 'discard': return { type: body.type, card: below(body.card, DECK.length) };
    default: throw invalid();
  }
}
