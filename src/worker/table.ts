import { DurableObject } from 'cloudflare:workers';
import type { Guest } from '../game/gathering.ts';
import type { RoomCup, Size } from '../game/room.ts';
import { largestAmong } from '../game/seating.ts';
import { type Board, show } from './board.ts';
import { Budget, MESSAGES, TALKS } from './budget.ts';
import type { Env } from './env.ts';
import { type Holding, holding } from './holding.ts';
import { receive } from './inbox.ts';
import { emptyRoom, load } from './keeping.ts';
import type { Kind } from './kind.ts';
import { resumed } from './pace.ts';
import { callerOf } from './requests.ts';
import { Sockets } from './sockets.ts';
import { Turns } from './turns.ts';
import { conclude, gather, woken } from './waking.ts';
import { addressOf } from './wire.ts';

export abstract class GameTable<G, P, T> extends DurableObject<Env> {
  private readonly board: Board<G, P, T>;
  private readonly turns: Turns<G, P, T>;

  constructor(ctx: DurableObjectState, env: Env, kind: Kind<G, P, T>) {
    super(ctx, env);
    const size = largestAmong(kind.rules.seats);
    this.board = { room: emptyRoom(size), unsaved: false, kind, storage: ctx.storage, sockets: new Sockets(ctx), budget: new Budget(MESSAGES), talks: new Budget(TALKS), env };
    this.turns = new Turns(this.board);
    void ctx.blockConcurrencyWhile(async () => {
      this.board.room = resumed(kind.rules, kind.mended(await load(ctx.storage, size)));
      this.turns.wind();
    });
  }

  gather(guests: readonly Guest[], size: Size, cup: RoomCup | null): Promise<string[]> {
    return this.turns.take(() => gather(this.board, guests, size, cup));
  }

  holding(): Promise<Holding> {
    return this.turns.take(() => holding(this.board));
  }

  conclude(): Promise<void> {
    return this.turns.take(() => conclude(this.board));
  }

  override fetch(request: Request): Response {
    const address = callerOf(request);
    if (this.board.sockets.full(address, this.board.room)) return new Response('this table has too many connections', { status: 429 });
    const client = this.board.sockets.open(address, this.env.VERSION.id);
    show(this.board, null);
    return new Response(null, { status: 101, webSocket: client });
  }

  override webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
    return this.turns.take(() => receive(this.board, socket, message, addressOf(this.ctx, socket)));
  }

  override webSocketClose(socket: WebSocket): Promise<void> {
    return this.turns.take(() => {
      show(this.board, socket);
      return Promise.resolve();
    });
  }

  override alarm(): Promise<void> {
    return this.turns.take(() => woken(this.board));
  }
}
