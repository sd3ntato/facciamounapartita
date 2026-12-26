import { below, flag, list, record } from '../fields.ts';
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
