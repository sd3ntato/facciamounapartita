import { DECK } from '../game/cards.ts';
import { invalid } from '../game/errors.ts';
import type { Draft, Place } from '../game/state.ts';
import type { Pointer } from '../protocol.ts';

const MAX_KEY = 1_000_000;
const REACH = 2;

export function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw invalid();
  return Object.fromEntries(Object.entries(value));
}

export function below(value: unknown, limit: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value >= limit) throw invalid();
  return value;
}

export function list<T>(value: unknown, limit: number, item: (entry: unknown) => T): T[] {
  if (!Array.isArray(value) || value.length > limit) throw invalid();
  return value.map(item);
}

export function cards(value: unknown): number[] {
  return list(value, DECK.length, entry => below(entry, DECK.length));
}

function fraction(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) throw invalid();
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

function coordinate(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > REACH) throw invalid();
  return value;
}

export function pointer(value: unknown): Pointer {
  const body = record(value);
  if (typeof body.carrying !== 'boolean') throw invalid();
  return { x: coordinate(body.x), y: coordinate(body.y), carrying: body.carrying };
}
