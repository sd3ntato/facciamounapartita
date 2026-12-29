import { flag, oneOf, record } from '../fields.ts';
import { invalid } from '../game/errors.ts';
import { LEVELS } from '../game/level.ts';
import type { Inbound } from '../protocol.ts';
import type { QueueOrder } from '../queueing.ts';
import { pointer, size, talk } from './fields.ts';
import { key, name, secret, session } from './seating.ts';

const BARE = ['cover', 'leave', 'start', 'next', 'rewind'] as const;

export function parsed(text: string, failure: () => Error): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw failure();
  }
}

export function command<P>(text: string, play: (body: Record<string, unknown>) => P): Inbound<P> {
  const body = record(parsed(text, invalid));
  const type = body.type;
  const bare = BARE.find(known => known === type);
  if (bare !== undefined) return { type: bare };
  if (type === 'bot') return { type, level: body.level === undefined ? 'easy' : oneOf(body.level, LEVELS) };
  if (type === 'cursor') return { type, pointer: pointer(body.pointer) };
  if (type === 'talk') return { type, talk: talk(body.talk) };
  if (type === 'join' || type === 'daily') return { type, name: name(body.name), session: session(body.session) };
  if (type === 'resume') return { type, token: secret(body.token), session: session(body.session) };
  if (type === 'sign') return { type, name: body.name === null ? null : name(body.name), session: session(body.session) };
  if (type === 'dismiss' || type === 'partner') return { type, name: name(body.name) };
  if (type === 'quick') return { type, quick: flag(body.quick) };
  if (type === 'size') return { type, size: size(body.size) };
  return { type: 'play', play: play(body) };
}

export function queueOrder(text: string): QueueOrder {
  const body = record(parsed(text, invalid));
  const type = body.type;
  if (type === 'accept') return { type };
  if (type === 'watch') return { type, session: session(body.session), size: size(body.size), device: key(body.device) };
  if (type !== 'queue' && type !== 'seek') throw invalid();
  return { type, name: name(body.name), session: session(body.session), size: size(body.size), device: key(body.device) };
}
