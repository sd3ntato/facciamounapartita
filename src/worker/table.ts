import { DurableObject } from 'cloudflare:workers';
import type { Guest } from '../game/gathering.ts';
import type { RoomCup, Size } from '../game/room.ts';
import { type Board, show } from './board.ts';
import { Budget, MESSAGES, TALKS } from './budget.ts';
import type { Env } from './env.ts';
import { type Holding, holding } from './holding.ts';
import { receive } from './inbox.ts';
import { emptyRoom, load } from './keeping.ts';
import type { Kind } from './kind.ts';
import { callerOf } from './requests.ts';
import { Sockets } from './sockets.ts';
import { conclude, gather, woken } from './waking.ts';
import { addressOf } from './wire.ts';

export abstract class GameTable<G, P, T> extends DurableObject<Env> {
  private readonly board: Board<G, P, T>;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(ctx: DurableObjectState, env: Env, kind: Kind<G, P, T>) {
    super(ctx, env);
    this.board = { room: emptyRoom(), unsaved: false, kind, storage: ctx.storage, sockets: new Sockets(ctx), budget: new Budget(MESSAGES), talks: new Budget(TALKS), env };
    void ctx.blockConcurrencyWhile(async () => { this.board.room = kind.mended(await load(ctx.storage)); });
  }

  gather(guests: readonly Guest[], size: Size, cup: RoomCup | null): Promise<string[]> {
    return this.inTurn(() => gather(this.board, guests, size, cup));
  }

  holding(): Promise<Holding> {
    return this.inTurn(() => holding(this.board));
  }

  conclude(): Promise<void> {
    return this.inTurn(() => conclude(this.board));
  }

  override fetch(request: Request): Response {
    const address = callerOf(request);
    if (this.board.sockets.full(address, this.board.room)) return new Response('this table has too many connections', { status: 429 });
    const client = this.board.sockets.open(address, this.env.VERSION.id);
    show(this.board, null);
    return new Response(null, { status: 101, webSocket: client });
  }

  override webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
    return this.inTurn(() => receive(this.board, socket, message, addressOf(this.ctx, socket)));
  }

  override webSocketClose(socket: WebSocket): Promise<void> {
    return this.inTurn(() => {
      show(this.board, socket);
      return Promise.resolve();
    });
  }

  override alarm(): Promise<void> {
    return this.inTurn(() => woken(this.board));
  }

  private inTurn<R>(work: () => Promise<R>): Promise<R> {
    const done = this.queue.then(work);
    this.queue = done.catch(() => undefined);
    return done;
  }
}
