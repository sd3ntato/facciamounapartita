import { DECK } from '../game/cards.ts';
import { invalid } from '../game/errors.ts';
import type { Command } from '../protocol.ts';
import { name, secret } from './seating.ts';

const MAX_GROUPS = 6;
const MAX_MELDS = 200;
const BARE = ['start', 'draw', 'take', 'undo', 'next'] as const;

function bare(type: unknown): type is (typeof BARE)[number] {
  return BARE.some(entry => entry === type);
}

function below(value: unknown, limit: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value >= limit) throw invalid();
  return value;
}

function list<T>(value: unknown, limit: number, item: (entry: unknown) => T): T[] {
  if (!Array.isArray(value) || value.length > limit) throw invalid();
  return value.map(item);
}

function cards(value: unknown): number[] {
  return list(value, DECK.length, entry => below(entry, DECK.length));
}

export function command(text: string): Command {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw invalid();
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw invalid();
  const body: Record<string, unknown> = Object.fromEntries(Object.entries(parsed));
  const type = body.type;
  if (bare(type)) return { type };
  if (type === 'join') return { type, name: name(body.name), token: secret(body.token) };
  if (type === 'meld') return { type, groups: list(body.groups, MAX_GROUPS, cards) };
  if (type === 'attach') return { type, meld: below(body.meld, MAX_MELDS), cards: cards(body.cards) };
  if (type === 'swap') return { type, meld: below(body.meld, MAX_MELDS), card: below(body.card, DECK.length) };
  if (type === 'discard') return { type, card: below(body.card, DECK.length) };
  throw invalid();
}
