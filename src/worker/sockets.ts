import type { Room } from '../game/room.ts';
import { view } from '../game/view.ts';
import type { Message, Pointer } from '../protocol.ts';

const MAX_SOCKETS = 24;
const CLOSED_FOR_IDLENESS = 4000;

function send(socket: WebSocket, message: Message): void {
  socket.send(JSON.stringify(message));
}

export class Sockets {
  private readonly ctx: DurableObjectState;

  constructor(ctx: DurableObjectState) {
    this.ctx = ctx;
  }

  full(): boolean {
    return this.ctx.getWebSockets().length >= MAX_SOCKETS;
  }

  open(): WebSocket {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(null);
    return client;
  }

  seatOf(socket: WebSocket): number | null {
    const attached: unknown = socket.deserializeAttachment();
    if (attached !== null && typeof attached !== 'number') throw new Error('a socket has a corrupt seat');
    return attached;
  }

  seat(socket: WebSocket, seat: number, token: string): void {
    socket.serializeAttachment(seat);
    send(socket, { type: 'seat', token });
  }

  broadcast(room: Room, leaving: WebSocket | null): void {
    const live = this.ctx.getWebSockets().filter(socket => socket !== leaving && socket.readyState === WebSocket.READY_STATE_OPEN);
    const online = new Set(live.map(socket => this.seatOf(socket)).filter(seat => seat !== null));
    for (const socket of live) send(socket, { type: 'view', view: view(room, this.seatOf(socket), online) });
  }

  tell(socket: WebSocket, message: string): void {
    send(socket, { type: 'error', message });
  }

  relay(from: WebSocket, pointer: Pointer): void {
    const seat = this.seatOf(from);
    if (seat === null) return;
    for (const socket of this.ctx.getWebSockets()) if (socket !== from && socket.readyState === WebSocket.READY_STATE_OPEN) send(socket, { type: 'cursor', seat, pointer });
  }

  closeAll(): void {
    for (const socket of this.ctx.getWebSockets()) socket.close(CLOSED_FOR_IDLENESS, 'tavolo chiuso per inattività');
  }
}
