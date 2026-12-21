import type { Room } from '../game/room.ts';
import { view } from '../game/view.ts';
import type { Pointer } from '../pointers.ts';
import { accept, addressOf, crowded, live, seatOf, send } from './wire.ts';

const MAX_SOCKETS = 24;
const CLOSED_FOR_IDLENESS = 4000;

export class Sockets {
  private readonly ctx: DurableObjectState;

  constructor(ctx: DurableObjectState) {
    this.ctx = ctx;
  }

  full(address: string): boolean {
    return this.ctx.getWebSockets().length >= MAX_SOCKETS || crowded(this.ctx, address);
  }

  someone(): string | null {
    const [socket] = live(this.ctx, null);
    return socket === undefined ? null : addressOf(this.ctx, socket);
  }

  open(address: string): WebSocket {
    return accept(this.ctx, address);
  }

  seat(socket: WebSocket, token: string | null): void {
    if (token !== null) socket.serializeAttachment(token);
    send(socket, { type: 'seat', token });
  }

  holds(room: Room, seat: number, leaving: WebSocket | null): boolean {
    return live(this.ctx, leaving).some(socket => seatOf(socket, room) === seat);
  }

  broadcast(room: Room, leaving: WebSocket | null): void {
    const open = live(this.ctx, leaving);
    const online = new Set(open.map(socket => seatOf(socket, room)).filter(seat => seat !== null));
    for (const socket of open) send(socket, { type: 'view', view: view(room, seatOf(socket, room), online) });
  }

  relay(from: WebSocket, pointer: Pointer, room: Room): void {
    const seat = seatOf(from, room);
    if (seat !== null) for (const socket of live(this.ctx, from)) send(socket, { type: 'cursor', seat, pointer });
  }

  closeAll(): void {
    for (const socket of this.ctx.getWebSockets()) socket.close(CLOSED_FOR_IDLENESS, 'tavolo chiuso per inattività');
  }
}
