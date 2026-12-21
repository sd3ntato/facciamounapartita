import type { Room } from '../game/room.ts';
import { view } from '../game/view.ts';
import type { Pointer } from '../protocol.ts';
import { seatOf, send } from './wire.ts';

const MAX_SOCKETS = 24;
const PER_ADDRESS = 12;
const CLOSED_FOR_IDLENESS = 4000;

export class Sockets {
  private readonly ctx: DurableObjectState;

  constructor(ctx: DurableObjectState) {
    this.ctx = ctx;
  }

  full(address: string): boolean {
    return this.ctx.getWebSockets().length >= MAX_SOCKETS || this.ctx.getWebSockets(address).length >= PER_ADDRESS;
  }

  open(address: string): WebSocket {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server, [address]);
    server.serializeAttachment(null);
    return client;
  }

  seat(socket: WebSocket, token: string | null): void {
    if (token !== null) socket.serializeAttachment(token);
    send(socket, { type: 'seat', token });
  }

  holds(room: Room, seat: number, leaving: WebSocket | null): boolean {
    return this.live(leaving).some(socket => seatOf(socket, room) === seat);
  }

  broadcast(room: Room, leaving: WebSocket | null): void {
    const live = this.live(leaving);
    const online = new Set(live.map(socket => seatOf(socket, room)).filter(seat => seat !== null));
    for (const socket of live) send(socket, { type: 'view', view: view(room, seatOf(socket, room), online) });
  }

  tell(socket: WebSocket, message: string): void {
    send(socket, { type: 'error', message });
  }

  relay(from: WebSocket, pointer: Pointer, room: Room): void {
    const seat = seatOf(from, room);
    if (seat !== null) for (const socket of this.live(from)) send(socket, { type: 'cursor', seat, pointer });
  }

  closeAll(): void {
    for (const socket of this.ctx.getWebSockets()) socket.close(CLOSED_FOR_IDLENESS, 'tavolo chiuso per inattività');
  }

  private live(except: WebSocket | null): WebSocket[] {
    return this.ctx.getWebSockets().filter(socket => socket !== except && socket.readyState === WebSocket.READY_STATE_OPEN);
  }
}
