import { entry } from '../game/errors.ts';
import { companions, type Ticket } from '../game/gathering.ts';
import { token } from '../game/random.ts';
import type { Size } from '../game/room.ts';
import type { Env } from './env.ts';
import { live, send } from './wire.ts';

interface Waiting extends Ticket {
  readonly socket: WebSocket;
}

export function ticketOf(socket: WebSocket): Ticket | null {
  return socket.deserializeAttachment() as Ticket | null;
}

export function hold(socket: WebSocket, { name, account, size, since }: Ticket): void {
  socket.serializeAttachment({ name, account, size, since } satisfies Ticket);
}

function waiting(ctx: DurableObjectState, size: Size, leaving: WebSocket | null): Waiting[] {
  return live(ctx, leaving).flatMap(socket => {
    const ticket = ticketOf(socket);
    return ticket?.size === size ? [{ ...ticket, socket }] : [];
  });
}

export async function match(ctx: DurableObjectState, env: Env, size: Size): Promise<void> {
  const chosen = companions(waiting(ctx, size, null), size);
  if (chosen === null) return;
  for (const { socket } of chosen) socket.serializeAttachment(null);
  const code = token();
  try {
    const seats = await env.TABLES.getByName(code).gather(chosen.map(({ name, account }) => ({ name, account })), size);
    chosen.forEach(({ socket }, index) => { send(socket, { type: 'matched', code, token: entry(seats, index, 'seat token') }); });
  } catch (error) {
    for (const one of chosen) hold(one.socket, one);
    throw error;
  }
}

export function announce(ctx: DurableObjectState, size: Size, leaving: WebSocket | null): void {
  const here = waiting(ctx, size, leaving);
  for (const { socket } of here) send(socket, { type: 'waiting', here: here.length, size });
}
