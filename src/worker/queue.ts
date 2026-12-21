import { DurableObject } from 'cloudflare:workers';
import { refuse } from '../game/errors.ts';
import { PING, PONG } from '../queueing.ts';
import { answering } from './answering.ts';
import { Budget } from './budget.ts';
import type { Env } from './env.ts';
import { announce, hold, match, ticketOf } from './matching.ts';
import { enqueue } from './parse.ts';
import { callerOf } from './requests.ts';
import { identify } from './sessions.ts';
import { accept, addressOf, crowded } from './wire.ts';

export class Queue extends DurableObject<Env> {
  private readonly budget = new Budget();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
  }

  override fetch(request: Request): Response {
    const address = callerOf(request);
    if (crowded(this.ctx, address)) return new Response('too many connections', { status: 429 });
    return new Response(null, { status: 101, webSocket: accept(this.ctx, address) });
  }

  override webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
    return answering(this.budget, socket, message, addressOf(this.ctx, socket), async text => {
      const order = enqueue(text);
      const account = await identify(this.env.SESSION_SECRET, order);
      refuse(ticketOf(socket) !== null, 'stai già cercando');
      hold(socket, { name: order.name, account, size: order.size, since: Date.now() });
      await match(this.ctx, this.env, order.size);
      announce(this.ctx, order.size, null);
    });
  }

  override webSocketClose(socket: WebSocket): void {
    const ticket = ticketOf(socket);
    if (ticket !== null) announce(this.ctx, ticket.size, socket);
  }
}
