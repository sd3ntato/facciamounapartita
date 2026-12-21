import { DurableObject } from 'cloudflare:workers';
import type { Guest } from '../game/gathering.ts';
import type { Size } from '../game/room.ts';
import type { Board } from './board.ts';
import { Budget } from './budget.ts';
import type { Env } from './env.ts';
import { receive } from './inbox.ts';
import { emptyRoom, load } from './keeping.ts';
import { leave } from './moves.ts';
import { callerOf } from './requests.ts';
import { Sockets } from './sockets.ts';
import { gather, woken } from './waking.ts';
import { addressOf } from './wire.ts';

export class Table extends DurableObject<Env> {
  private readonly board: Board;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.board = { room: emptyRoom(), unsaved: false, storage: ctx.storage, sockets: new Sockets(ctx), budget: new Budget(), env };
    void ctx.blockConcurrencyWhile(async () => { this.board.room = await load(ctx.storage); });
  }

  gather(guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.inTurn(() => gather(this.board, guests, size));
  }

  override fetch(request: Request): Response {
    const address = callerOf(request);
    if (this.board.sockets.full(address)) return new Response('this table has too many connections', { status: 429 });
    const client = this.board.sockets.open(address);
    this.board.sockets.broadcast(this.board.room, null);
    return new Response(null, { status: 101, webSocket: client });
  }

  override webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
    return this.inTurn(() => receive(this.board, socket, message, addressOf(this.ctx, socket)));
  }

  override webSocketClose(socket: WebSocket): Promise<void> {
    return this.inTurn(() => leave(this.board, socket));
  }

  override alarm(): Promise<void> {
    return this.inTurn(() => woken(this.board));
  }

  private inTurn<T>(work: () => Promise<T>): Promise<T> {
    const done = this.queue.then(work);
    this.queue = done.catch(() => undefined);
    return done;
  }
}
