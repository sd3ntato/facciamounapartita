import { DECK } from '../game/cards.ts';
import { invalid } from '../game/errors.ts';
import { type Size, SIZES } from '../game/room.ts';
import { type Draft, type Place, REACH } from '../game/state.ts';
import type { Pointer, Zone } from '../pointers.ts';

const MAX_KEY = 1_000_000;
const ZONES: readonly Zone[] = ['table', 'hand'];

export function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw invalid();
  return Object.fromEntries(Object.entries(value));
}

export function below(value: unknown, limit: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value >= limit) throw invalid();
  return value;
}

export function size(value: unknown): Size {
  const found = SIZES.find(known => known === value);
  if (found === undefined) throw invalid();
  return found;
}

export function list<T>(value: unknown, limit: number, item: (entry: unknown) => T): T[] {
  if (!Array.isArray(value) || value.length > limit) throw invalid();
  return value.map(item);
}

export function cards(value: unknown): number[] {
  return list(value, DECK.length, entry => below(entry, DECK.length));
}

function fraction(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < -REACH || value > 1 + REACH) throw invalid();
  return value;
}

export function flag(value: unknown): boolean {
  if (typeof value !== 'boolean') throw invalid();
  return value;
}

export function place(value: unknown): Place {
  const body = record(value);
  return { x: fraction(body.x), y: fraction(body.y) };
}

export function draft(value: unknown): Draft {
  const body = record(value);
  return { key: below(body.key, MAX_KEY), cards: cards(body.cards), at: place(body.at) };
}

export function pointer(value: unknown): Pointer {
  const body = record(value);
  const zone = ZONES.find(known => known === body.zone);
  if (zone === undefined) throw invalid();
  return { zone, x: fraction(body.x), y: fraction(body.y), carrying: flag(body.carrying) };
}
