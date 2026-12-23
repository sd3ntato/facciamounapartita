import { DurableObject } from 'cloudflare:workers';
import { refuse } from '../game/errors.ts';
import type { Guest } from '../game/gathering.ts';
import type { Size } from '../game/room.ts';
import { PING, PONG } from '../queueing.ts';
import { answering } from './answering.ts';
import { Budget } from './budget.ts';
import type { Env } from './env.ts';
import { announce, hold, settle, ticketOf } from './matching.ts';
import { enqueue } from './parse.ts';
import { callerOf } from './requests.ts';
import { identify } from './sessions.ts';
import { accept, addressOf, crowded } from './wire.ts';

export abstract class WaitingRoom extends DurableObject<Env> {
  private readonly budget = new Budget();

  protected abstract gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]>;

  override fetch(request: Request): Response {
    const address = callerOf(request);
    if (crowded(this.ctx, address)) return new Response('too many connections', { status: 429 });
    return new Response(null, { status: 101, webSocket: accept(this.ctx, address).client });
  }

  override webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
    return answering(this.budget, socket, message, addressOf(this.ctx, socket), async text => {
      if (text === PING) return this.beat(socket);
      const order = enqueue(text);
      const account = await identify(this.env.SESSION_SECRET, order);
      refuse(ticketOf(socket) !== null, 'stai già cercando');
      const now = Date.now();
      hold(socket, { name: order.name, account, size: order.size, since: now, seen: now, device: order.device });
      await this.settle(order.size);
    });
  }

  private settle(size: Size): Promise<void> {
    return settle(this.ctx, (code, guests) => this.gather(code, guests, size), size);
  }

  private async beat(socket: WebSocket): Promise<void> {
    socket.send(PONG);
    const ticket = ticketOf(socket);
    if (ticket === null) return;
    hold(socket, { ...ticket, seen: Date.now() });
    await this.settle(ticket.size);
  }

  override webSocketClose(socket: WebSocket): void {
    const ticket = ticketOf(socket);
    if (ticket !== null) announce(this.ctx, ticket.size, socket);
  }
}
