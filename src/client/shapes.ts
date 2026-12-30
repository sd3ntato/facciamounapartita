import type { Grant, Stats } from '../protocol.ts';
import type { Placed, Today } from '../ranking.ts';

export function count(value: unknown): number {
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

export interface Finish {
  readonly own: number;
  readonly other: number;
  readonly margin: number;
}

export interface Challenge {
  readonly day: string;
  readonly code: string;
  readonly finish: Finish | null;
}

export function whole(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) throw new Error('a score is malformed');
  return value;
}

function finishOf(value: unknown): Finish {
  if (typeof value !== 'object' || value === null || !('own' in value) || !('other' in value) || !('margin' in value)) throw new Error('a finish is malformed');
  return { own: whole(value.own), other: whole(value.other), margin: whole(value.margin) };
}

export function challengeOf(value: unknown): Challenge {
  if (typeof value !== 'object' || value === null || !('day' in value) || !('code' in value) || !('finish' in value)) throw new Error('a challenge is malformed');
  const { day, code, finish } = value;
  if (typeof day !== 'string' || typeof code !== 'string') throw new Error('a challenge is malformed');
  return { day, code, finish: finish === null ? null : finishOf(finish) };
}

function placedOf(value: unknown): Placed {
  if (typeof value !== 'object' || value === null || !('place' in value) || !('name' in value) || !('avatar' in value) || !('own' in value) || !('other' in value) || !('yours' in value)) throw new Error('a place in the ranking is malformed');
  const { place, name, avatar, own, other, yours } = value;
  if (typeof name !== 'string' || (typeof avatar !== 'string' && avatar !== null) || typeof yours !== 'boolean') throw new Error('a place in the ranking is malformed');
  return { place: count(place), name, avatar, own: whole(own), other: whole(other), yours };
}

export function todayOf(value: unknown): Today {
  if (typeof value !== 'object' || value === null || !('day' in value) || !('players' in value) || !('place' in value) || !('best' in value) || typeof value.day !== 'string' || !Array.isArray(value.best)) throw new Error('the challenge of today is malformed');
  return { day: value.day, players: count(value.players), place: value.place === null ? null : count(value.place), best: value.best.map(placedOf) };
}
