import type { PartyMessage } from '../party/party.ts';
import type { Message } from '../protocol.ts';
import type { QueueMessage } from '../queueing.ts';

export const PER_ADDRESS = 12;

export function crowded(ctx: DurableObjectState, address: string, most: number): boolean {
  return ctx.getWebSockets(address).length >= most;
}

interface Accepted {
  readonly client: WebSocket;
  readonly server: WebSocket;
}

export function accept(ctx: DurableObjectState, address: string): Accepted {
  const { 0: client, 1: server } = new WebSocketPair();
  ctx.acceptWebSocket(server, [address]);
  server.serializeAttachment(null);
  return { client, server };
}

export function live(ctx: DurableObjectState, except: WebSocket | null): WebSocket[] {
  return ctx.getWebSockets().filter(socket => socket !== except && socket.readyState === WebSocket.READY_STATE_OPEN);
}

export function send(socket: WebSocket, message: Message<unknown> | QueueMessage | PartyMessage<unknown>): void {
  socket.send(JSON.stringify(message));
}

export function addressOf(ctx: DurableObjectState, socket: WebSocket): string {
  const [address] = ctx.getTags(socket);
  if (address === undefined) throw new Error('a socket has no address');
  return address;
}

export function seatOf(socket: WebSocket, seats: readonly { readonly token: string | null }[]): number | null {
  const attached: unknown = socket.deserializeAttachment();
  if (attached !== null && typeof attached !== 'string') throw new Error('a socket has a corrupt seat');
  if (attached === null) return null;
  const seat = seats.findIndex(({ token }) => token === attached);
  return seat < 0 ? null : seat;
}
