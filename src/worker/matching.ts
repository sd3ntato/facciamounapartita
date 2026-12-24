import { entry } from '../game/errors.ts';
import { companions, type Guest, present, type Ticket } from '../game/gathering.ts';
import { token } from '../game/random.ts';
import type { Size } from '../game/room.ts';
import type { Watch } from '../queueing.ts';
import { live, send } from './wire.ts';

const ANSWER_WITHIN = 20_000;

export interface Hall {
  readonly ctx: DurableObjectState;
  readonly leaving: WebSocket | null;
  readonly gather: (code: string, guests: readonly Guest[], size: Size) => Promise<string[]>;
}

interface Waiting extends Ticket {
  readonly socket: WebSocket;
}

interface Watcher extends Pick<Watch, 'size' | 'device'> {
  readonly told: boolean;
}

function heldBy(socket: WebSocket): Ticket | Watcher | null {
  return socket.deserializeAttachment() as Ticket | Watcher | null;
}

export function ticketOf(socket: WebSocket): Ticket | null {
  const held = heldBy(socket);
  return held === null || 'told' in held ? null : held;
}

export function watch(socket: WebSocket, { size, device }: Watch, told: boolean): void {
  socket.serializeAttachment({ size, device, told } satisfies Watcher);
}

export function hold(socket: WebSocket, { name, account, size, since, seen, device, playing, offer }: Ticket): void {
  socket.serializeAttachment({ name, account, size, since, seen, device, playing, offer } satisfies Ticket);
}

function everyone({ ctx, leaving }: Hall): Waiting[] {
  return live(ctx, leaving).flatMap(socket => {
    const ticket = ticketOf(socket);
    return ticket === null ? [] : [{ ...ticket, socket }];
  });
}

function party(hall: Hall, code: string): Waiting[] {
  return everyone(hall).filter(({ offer }) => offer?.code === code);
}

function free(one: Waiting): void {
  hold(one.socket, { ...one, offer: null });
  send(one.socket, { type: 'waiting' });
}

function reportMissing(people: readonly Waiting[]): void {
  const names = people.filter(({ offer }) => offer?.accepted === false).map(({ name }) => name);
  for (const { offer, socket } of people) if (offer?.accepted === true) send(socket, { type: 'awaiting', names });
}

async function schedule({ ctx }: Hall, people: readonly Waiting[]): Promise<void> {
  const ends = people.flatMap(({ offer }) => offer === null ? [] : [offer.until]);
  if (ends.length > 0) await ctx.storage.setAlarm(Math.min(...ends));
}

async function seat({ gather }: Hall, people: readonly Waiting[], code: string, size: Size): Promise<void> {
  for (const { socket } of people) socket.serializeAttachment(null);
  const seats = await gather(code, people.map(({ name, account }) => ({ name, account })), size).catch((error: unknown) => {
    for (const one of people) if (one.socket.readyState === WebSocket.READY_STATE_OPEN) free(one);
    throw error;
  });
  people.forEach(({ socket }, index) => {
    if (socket.readyState === WebSocket.READY_STATE_OPEN) send(socket, { type: 'matched', code, token: entry(seats, index, 'seat token') });
  });
}

async function propose(hall: Hall, chosen: readonly Waiting[], code: string): Promise<void> {
  const until = Date.now() + ANSWER_WITHIN;
  for (const one of chosen) {
    hold(one.socket, { ...one, offer: { code, until, accepted: !one.playing } });
    if (one.playing) send(one.socket, { type: 'offered', names: chosen.filter(other => other !== one).map(({ name }) => name) });
  }
  reportMissing(party(hall, code));
  await schedule(hall, everyone(hall));
}

export async function match(hall: Hall, size: Size): Promise<void> {
  const now = Date.now();
  const chosen = companions(everyone(hall).filter(one => present(one, now)), size);
  if (chosen === null) return;
  const code = token();
  await (chosen.some(({ playing }) => playing) ? propose(hall, chosen, code) : seat(hall, chosen, code, size));
}

export async function accept(hall: Hall, socket: WebSocket): Promise<void> {
  const ticket = ticketOf(socket);
  if (ticket === null || ticket.offer === null) return;
  const { offer, size } = ticket;
  hold(socket, { ...ticket, offer: { ...offer, accepted: true } });
  const people = party(hall, offer.code);
  if (people.every(one => one.offer?.accepted === true)) await seat(hall, people, offer.code, size);
  else reportMissing(people);
}

export async function depart(hall: Hall, ticket: Ticket): Promise<void> {
  if (ticket.offer === null) return;
  party(hall, ticket.offer.code).forEach(free);
  await match(hall, ticket.size);
}

export async function expire(hall: Hall): Promise<void> {
  const now = Date.now();
  const silent = everyone(hall).filter(({ offer }) => offer !== null && !offer.accepted && offer.until <= now);
  for (const { socket } of silent) {
    socket.serializeAttachment(null);
    send(socket, { type: 'dropped' });
  }
  for (const ticket of silent) await depart(hall, ticket);
  await schedule(hall, everyone(hall));
}

export function tellWatchers(hall: Hall): void {
  const now = Date.now();
  const waiting = everyone(hall).filter(one => one.offer === null && present(one, now));
  for (const socket of live(hall.ctx, hall.leaving)) {
    const held = heldBy(socket);
    if (held === null || !('told' in held)) continue;
    const here = waiting.some(({ size, device }) => size === held.size && device !== held.device);
    if (here === held.told) continue;
    socket.serializeAttachment({ ...held, told: here } satisfies Watcher);
    send(socket, { type: 'around', here });
  }
}
