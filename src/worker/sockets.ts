import type { Room } from '../game/room.ts';
import type { Rules } from '../game/rules.ts';
import { view } from '../game/view.ts';
import type { Pointer } from '../pointers.ts';
import { CLOSED_FOR_ROOM } from '../protocol.ts';
import { PING, PONG } from '../queueing.ts';
import type { Ranking } from '../ranking.ts';
import type { Talk } from '../talk.ts';
import { accept, addressOf, crowded, live, PER_ADDRESS, seatOf, send } from './wire.ts';

const MAX_SOCKETS = 24;
const CLOSED_FOR_IDLENESS = 4000;

export class Sockets {
  private readonly ctx: DurableObjectState;

  constructor(ctx: DurableObjectState) {
    this.ctx = ctx;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
  }

  full(address: string, room: Room<unknown>): boolean {
    return crowded(this.ctx, address, PER_ADDRESS) || (this.ctx.getWebSockets().length >= MAX_SOCKETS && !this.madeRoom(room));
  }

  someone(): string | null {
    const [socket] = live(this.ctx, null);
    return socket === undefined ? null : addressOf(this.ctx, socket);
  }

  open(address: string, version: string): WebSocket {
    const { client, server } = accept(this.ctx, address);
    send(server, { type: 'version', id: version });
    return client;
  }

  seat(socket: WebSocket, token: string | null): void {
    if (token !== null) socket.serializeAttachment(token);
    send(socket, { type: 'seat', token });
  }

  holds(room: Room<unknown>, seat: number, leaving: WebSocket | null): boolean {
    return live(this.ctx, leaving).some(socket => seatOf(socket, room.seats) === seat);
  }

  broadcast<G, P, T>(rules: Rules<G, P, T>, room: Room<G>, leaving: WebSocket | null): void {
    const open = live(this.ctx, leaving);
    const online = new Set(open.map(socket => seatOf(socket, room.seats)).filter(seat => seat !== null));
    for (const socket of open) send(socket, { type: 'view', view: view(rules, room, seatOf(socket, room.seats), online) });
  }

  announce(ranking: Ranking): void {
    for (const socket of live(this.ctx, null)) send(socket, { type: 'ranking', ranking });
  }

  relay(from: WebSocket, pointer: Pointer, room: Room<unknown>): void {
    const seat = seatOf(from, room.seats);
    if (seat !== null) for (const socket of live(this.ctx, from)) send(socket, { type: 'cursor', seat, pointer });
  }

  pass(seat: number, talk: Talk, room: Room<unknown>): void {
    for (const socket of live(this.ctx, null)) {
      const listener = seatOf(socket, room.seats);
      if (listener !== null && listener !== seat) send(socket, { type: 'talk', seat, talk });
    }
  }

  private madeRoom(room: Room<unknown>): boolean {
    const open = live(this.ctx, null);
    const seats = open.map(socket => seatOf(socket, room.seats));
    const spare = open.find((_, index) => seats[index] === null) ?? open.find((_, index) => seats.indexOf(seats[index] ?? null) !== index);
    spare?.close(CLOSED_FOR_ROOM, 'troppe persone al tavolo');
    return spare !== undefined;
  }

  closeAll(): void {
    for (const socket of this.ctx.getWebSockets()) socket.close(CLOSED_FOR_IDLENESS, 'tavolo chiuso per inattività');
  }
}
