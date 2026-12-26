import { below } from '../fields.ts';
import { invalid } from '../game/errors.ts';
import { DECK } from '../game/neapolitan.ts';
import type { Throw } from '../game/trick.ts';

export function throwing(body: Record<string, unknown>): Throw {
  if (body.type !== 'throw') throw invalid();
  return { type: body.type, card: below(body.card, DECK.length) };
}
