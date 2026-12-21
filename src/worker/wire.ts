import type { Room } from '../game/room.ts';
import type { Message } from '../protocol.ts';

export function send(socket: WebSocket, message: Message): void {
  socket.send(JSON.stringify(message));
}

export function addressOf(ctx: DurableObjectState, socket: WebSocket): string {
  const [address] = ctx.getTags(socket);
  if (address === undefined) throw new Error('a socket has no address');
  return address;
}

export function seatOf(socket: WebSocket, room: Room): number | null {
  const attached: unknown = socket.deserializeAttachment();
  if (attached !== null && typeof attached !== 'string') throw new Error('a socket has a corrupt seat');
  const seat = room.seats.findIndex(held => held.token === attached);
  return seat < 0 ? null : seat;
}
