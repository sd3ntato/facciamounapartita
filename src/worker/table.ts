import { DurableObject } from 'cloudflare:workers';
import { apply, secretOf } from '../game/command.ts';
import { GameError, invalid } from '../game/errors.ts';
import type { Room } from '../game/room.ts';
import { type Command, MAX_MESSAGE } from '../protocol.ts';
import type { Env } from './env.ts';
import { emptyRoom, load, save } from './keeping.ts';
import { command } from './parse.ts';
import { Sockets } from './sockets.ts';

export class Table extends DurableObject<Env> {
  private room: Room = emptyRoom();
  private readonly sockets = new Sockets(this.ctx);

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    void ctx.blockConcurrencyWhile(async () => {
      this.room = await load(ctx.storage);
    });
  }

  override fetch(): Response {
    if (this.sockets.full()) return new Response('this table has too many connections', { status: 429 });
    const client = this.sockets.open();
    this.sockets.broadcast(this.room, null);
    return new Response(null, { status: 101, webSocket: client });
  }

  override async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
    try {
      if (typeof message !== 'string' || message.length > MAX_MESSAGE) throw invalid();
      const order = command(message);
      if (order.type === 'cursor') this.sockets.relay(socket, order.pointer);
      else await this.play(socket, order);
    } catch (error) {
      if (!(error instanceof GameError)) console.error(error);
      this.sockets.tell(socket, error instanceof GameError ? error.message : 'errore interno, riprova');
    }
  }

  private async play(socket: WebSocket, order: Command): Promise<void> {
    const draft = structuredClone(this.room);
    const seated = apply(draft, this.sockets.seatOf(socket), order);
    await save(this.ctx.storage, draft);
    this.room = draft;
    if (seated !== null) this.sockets.seat(socket, seated, secretOf(draft, seated));
    this.sockets.broadcast(this.room, null);
  }

  override webSocketClose(socket: WebSocket): void {
    this.sockets.broadcast(this.room, socket);
  }

  override async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll();
    this.room = emptyRoom();
    this.sockets.closeAll();
  }
}
