import { below, flag, list, record } from '../fields.ts';
import { invalid } from '../game/errors.ts';
import { DECK } from '../game/french.ts';
import { type Size, SIZES } from '../game/room.ts';
import { type Place, REACH } from '../geometry.ts';
import { PILES, type Pointer, type Zone } from '../pointers.ts';
import { PHRASES, type Talk, validText } from '../talk.ts';

const ZONES: readonly Zone[] = ['table', 'hand', ...PILES];

export function size(value: unknown): Size {
  const found = SIZES.find(known => known === value);
  if (found === undefined) throw invalid();
  return found;
}

function fraction(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < -REACH || value > 1 + REACH) throw invalid();
  return value;
}

export function frenchCards(value: unknown): number[] {
  return list(value, DECK.length, entry => below(entry, DECK.length));
}

export function place(value: unknown): Place {
  const body = record(value);
  return { x: fraction(body.x), y: fraction(body.y) };
}

export function pointer(value: unknown): Pointer {
  const body = record(value);
  const zone = ZONES.find(known => known === body.zone);
  if (zone === undefined) throw invalid();
  return { zone, x: fraction(body.x), y: fraction(body.y), carrying: flag(body.carrying) };
}

export function talk(value: unknown): Talk {
  const { kind, phrase, text, asking } = record(value);
  if (kind === 'phrase') return { kind, phrase: below(phrase, PHRASES.length) };
  if (kind === 'open') return { kind, asking: flag(asking) };
  if (kind === 'close' || kind === 'back') return { kind };
  if (kind !== 'text' || typeof text !== 'string' || !validText(text)) throw invalid();
  return { kind, text };
}
