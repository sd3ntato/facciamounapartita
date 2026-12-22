import { entry } from '../game/errors.ts';
import { companions, distinct, type Guest, present, type Ticket } from '../game/gathering.ts';
import { token } from '../game/random.ts';
import type { Size } from '../game/room.ts';
import { live, send } from './wire.ts';

export type Gather = (code: string, guests: readonly Guest[]) => Promise<string[]>;

interface Waiting extends Ticket {
  readonly socket: WebSocket;
}

export function ticketOf(socket: WebSocket): Ticket | null {
  return socket.deserializeAttachment() as Ticket | null;
}

export function hold(socket: WebSocket, { name, account, size, since, seen, device }: Ticket): void {
  socket.serializeAttachment({ name, account, size, since, seen, device } satisfies Ticket);
}

function waiting(ctx: DurableObjectState, size: Size, leaving: WebSocket | null): Waiting[] {
  const now = Date.now();
  return live(ctx, leaving).flatMap(socket => {
    const ticket = ticketOf(socket);
    return ticket?.size === size && present(ticket, now) ? [{ ...ticket, socket }] : [];
  });
}

async function match(ctx: DurableObjectState, gather: Gather, size: Size): Promise<void> {
  const chosen = companions(waiting(ctx, size, null), size);
  if (chosen === null) return;
  for (const { socket } of chosen) socket.serializeAttachment(null);
  const code = token();
  const seats = await gather(code, chosen.map(({ name, account }) => ({ name, account }))).catch((error: unknown) => {
    for (const one of chosen) hold(one.socket, one);
    throw error;
  });
  chosen.forEach(({ socket }, index) => {
    if (socket.readyState === WebSocket.READY_STATE_OPEN) send(socket, { type: 'matched', code, token: entry(seats, index, 'seat token') });
  });
}

export function announce(ctx: DurableObjectState, size: Size, leaving: WebSocket | null): void {
  const here = waiting(ctx, size, leaving);
  const people = distinct(here).length;
  for (const { socket } of here) send(socket, { type: 'waiting', here: people, size });
}

export async function settle(ctx: DurableObjectState, gather: Gather, size: Size): Promise<void> {
  await match(ctx, gather, size);
  announce(ctx, size, null);
}
