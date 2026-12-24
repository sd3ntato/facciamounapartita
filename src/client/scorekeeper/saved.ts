import type { Round, Sheet, Tally } from '../../burraco/reckoning.ts';
import { count } from '../shapes.ts';

const KEY = 'burraco-scorekeeper';

function flag(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new Error('a saved choice is malformed');
  return value;
}

function name(value: unknown): string {
  if (typeof value !== 'string') throw new Error('a saved name is malformed');
  return value;
}

function pair<T>(value: unknown, read: (item: unknown) => T): [T, T] {
  if (!Array.isArray(value) || value.length !== 2) throw new Error('a saved pair is malformed');
  return [read(value[0]), read(value[1])];
}

function tally(value: unknown): Tally {
  if (typeof value !== 'object' || value === null || !('clean' in value) || !('half' in value) || !('dirty' in value) || !('laid' in value) || !('held' in value) || !('closed' in value) || !('potless' in value)) throw new Error('a saved tally is malformed');
  return { clean: count(value.clean), half: count(value.half), dirty: count(value.dirty), laid: count(value.laid), held: count(value.held), closed: flag(value.closed), potless: flag(value.potless) };
}

function round(value: unknown): Round {
  return pair(value, tally);
}

function rounds(value: unknown): Round[] {
  if (!Array.isArray(value)) throw new Error('the saved rounds are malformed');
  return value.map(round);
}

export function savedSheet(): Sheet | null {
  const text = localStorage.getItem(KEY);
  if (text === null) return null;
  const value: unknown = JSON.parse(text);
  if (typeof value !== 'object' || value === null || !('names' in value) || !('rounds' in value) || !('later' in value) || !('draft' in value)) throw new Error('the saved sheet is malformed');
  return { names: pair(value.names, name), rounds: rounds(value.rounds), later: rounds(value.later), draft: round(value.draft) };
}

export function onSheetSaved(changed: () => void): void {
  addEventListener('storage', ({ key }) => { if (key === KEY || key === null) changed(); });
}

export function saveSheet(sheet: Sheet): void {
  localStorage.setItem(KEY, JSON.stringify(sheet));
}
