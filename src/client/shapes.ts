import type { Grant, Stats } from '../protocol.ts';

function count(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) throw new Error('a count from the server is malformed');
  return value;
}

export function grantOf(value: unknown): Grant {
  if (typeof value !== 'object' || value === null || !('session' in value) || !('expires' in value) || !('name' in value)) throw new Error('a session is malformed');
  const { session, expires, name } = value;
  if (typeof session !== 'string' || (typeof name !== 'string' && name !== null)) throw new Error('a session is malformed');
  return { session, expires: count(expires), name };
}

export function statsOf(value: unknown): Stats {
  if (typeof value !== 'object' || value === null || !('played' in value) || !('won' in value) || !('closed' in value)) throw new Error('stats are malformed');
  return { played: count(value.played), won: count(value.won), closed: value.closed === null ? null : count(value.closed) };
}
