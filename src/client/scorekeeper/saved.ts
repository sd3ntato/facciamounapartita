import type { Round, Sheet, Tally } from '../../burraco/reckoning.ts';
import type { Loss, Sheet as LossSheet } from '../../scala40/reckoning.ts';
import { FEWEST, LIMITS, MOST } from '../../scala40/reckoning.ts';
import { count, whole } from '../shapes.ts';

function flag(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new Error('a saved choice is malformed');
  return value;
}

function name(value: unknown): string {
  if (typeof value !== 'string') throw new Error('a saved name is malformed');
  return value;
}

function list<T>(value: unknown, read: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw new Error('a saved list is malformed');
  return value.map(read);
}

function pair<T>(value: unknown, read: (item: unknown) => T): [T, T] {
  const [first, second, ...others] = list(value, read);
  if (first === undefined || second === undefined || others.length > 0) throw new Error('a saved pair is malformed');
  return [first, second];
}

function tally(value: unknown): Tally {
  if (typeof value !== 'object' || value === null || !('clean' in value) || !('half' in value) || !('dirty' in value) || !('laid' in value) || !('held' in value) || !('closed' in value) || !('potless' in value)) throw new Error('a saved tally is malformed');
  return { clean: count(value.clean), half: count(value.half), dirty: count(value.dirty), laid: count(value.laid), held: count(value.held), closed: flag(value.closed), potless: flag(value.potless) };
}

function round(value: unknown): Round {
  return pair(value, tally);
}

export function burracoSheet(value: unknown): Sheet {
  if (typeof value !== 'object' || value === null || !('names' in value) || !('rounds' in value) || !('later' in value) || !('draft' in value)) throw new Error('the saved sheet is malformed');
  return { names: pair(value.names, name), rounds: list(value.rounds, round), later: list(value.later, round), draft: round(value.draft) };
}

export function scala40Sheet(value: unknown): LossSheet {
  if (typeof value !== 'object' || value === null || !('names' in value) || !('limit' in value) || !('rounds' in value) || !('later' in value) || !('draft' in value)) throw new Error('the saved sheet is malformed');
  const names = list(value.names, name);
  const limit = LIMITS.find(known => known === value.limit);
  if (names.length < FEWEST || names.length > MOST || limit === undefined) throw new Error('the saved players are malformed');
  const loss = (item: unknown): Loss => {
    if (typeof item !== 'object' || item === null || !('points' in item) || !('back' in item)) throw new Error('a saved hand is malformed');
    const points = list(item.points, whole);
    if (points.length !== names.length) throw new Error('a saved hand misses a player');
    const back = item.back === null ? null : count(item.back);
    if (back !== null && back >= names.length) throw new Error('a saved return misses its player');
    return { points, back };
  };
  return { names, limit, rounds: list(value.rounds, loss), later: list(value.later, loss), draft: loss(value.draft) };
}
