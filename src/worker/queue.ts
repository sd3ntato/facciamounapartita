import { DurableObject } from 'cloudflare:workers';
import { refuse } from '../game/errors.ts';
import type { Guest } from '../game/gathering.ts';
import type { Size } from '../game/room.ts';
import { type Enqueue, PING, PONG, type Watch } from '../queueing.ts';
import { answering } from './answering.ts';
import { Budget, MESSAGES } from './budget.ts';
import { afford } from './costs.ts';
import type { Env } from './env.ts';
import { accept, depart, expire, type Hall, hold, match, tellWatchers, ticketOf, watch } from './matching.ts';
import { queueOrder } from './parse.ts';
import { callerOf } from './requests.ts';
import { identify } from './sessions.ts';
import { accept as open, addressOf, crowded, PER_ADDRESS, send } from './wire.ts';

const SEARCHING = 4;

export abstract class WaitingRoom extends DurableObject<Env> {
  private readonly budget = new Budget(MESSAGES);

  protected abstract gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]>;

  override fetch(request: Request): Response {
    const address = callerOf(request);
    if (crowded(this.ctx, address, PER_ADDRESS)) return new Response('too many connections', { status: 429 });
    return new Response(null, { status: 101, webSocket: open(this.ctx, address).client });
  }

  override webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
    return answering(this.budget, socket, message, addressOf(this.ctx, socket), async text => {
      await this.obey(socket, text);
      tellWatchers(this.hall(null));
    });
  }

  override async webSocketClose(socket: WebSocket): Promise<void> {
    const ticket = ticketOf(socket);
    if (ticket === null) return;
    await depart(this.hall(socket), ticket);
    tellWatchers(this.hall(socket));
  }

  override async alarm(): Promise<void> {
    await expire(this.hall(null));
    tellWatchers(this.hall(null));
  }

  private async obey(socket: WebSocket, text: string): Promise<void> {
    if (text === PING) return this.beat(socket);
    const order = queueOrder(text);
    if (order.type === 'accept') return accept(this.hall(null), socket);
    return order.type === 'watch' ? this.lookOut(socket, order) : this.enqueue(socket, order);
  }

  private async lookOut(socket: WebSocket, order: Watch): Promise<void> {
    await afford(this.env, addressOf(this.ctx, socket));
    const account = await identify(this.env, order);
    refuse(ticketOf(socket) !== null, 'stai già cercando');
    watch(socket, { size: order.size, device: order.device, account, told: false });
  }

  private async enqueue(socket: WebSocket, order: Enqueue): Promise<void> {
    refuse(ticketOf(socket) !== null, 'stai già cercando');
    const address = addressOf(this.ctx, socket);
    await afford(this.env, address);
    const account = await identify(this.env, order);
    refuse(ticketOf(socket) !== null, 'stai già cercando');
    refuse(this.ctx.getWebSockets(address).filter(other => ticketOf(other) !== null).length >= SEARCHING, 'da questa connessione state già cercando in tanti, riprova tra poco');
    const now = Date.now();
    hold(socket, { name: order.name, account, size: order.size, since: now, seen: now, device: order.device, playing: order.type === 'seek', offer: null });
    send(socket, { type: 'waiting' });
    await match(this.hall(null), order.size);
  }

  private hall(leaving: WebSocket | null): Hall {
    return { ctx: this.ctx, leaving, gather: (code, guests, size) => this.gather(code, guests, size) };
  }

  private async beat(socket: WebSocket): Promise<void> {
    socket.send(PONG);
    const ticket = ticketOf(socket);
    if (ticket === null) return;
    hold(socket, { ...ticket, seen: Date.now() });
    await match(this.hall(null), ticket.size);
  }
}
