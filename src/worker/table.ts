import { DurableObject } from 'cloudflare:workers';
import { apply, secretOf } from '../game/command.ts';
import { GameError, invalid } from '../game/errors.ts';
import type { Room } from '../game/room.ts';
import { MAX_MESSAGE, type Message } from '../protocol.ts';
import type { Env } from './env.ts';
import { command } from './parse.ts';
import { Sockets } from './sockets.ts';

const KEY = 'room';
const IDLE = 7 * 24 * 60 * 60 * 1000;

export class Table extends DurableObject<Env> {
  private room: Room = { seats: [], game: null };
  private readonly sockets = new Sockets(this.ctx);

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    void ctx.blockConcurrencyWhile(async () => {
      const stored = await ctx.storage.get<Room>(KEY);
      if (stored !== undefined) this.room = stored;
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
      const draft = structuredClone(this.room);
      const seated = apply(draft, this.sockets.seatOf(socket), command(message));
      await this.ctx.storage.put(KEY, draft);
      await this.ctx.storage.setAlarm(Date.now() + IDLE);
      this.room = draft;
      if (seated !== null) this.sockets.seat(socket, seated, secretOf(draft, seated));
      this.sockets.broadcast(this.room, null);
    } catch (error) {
      if (!(error instanceof GameError)) console.error(error);
      const text = error instanceof GameError ? error.message : 'errore interno, riprova';
      const reply: Message = { type: 'error', message: text };
      socket.send(JSON.stringify(reply));
    }
  }

  override webSocketClose(socket: WebSocket): void {
    this.sockets.broadcast(this.room, socket);
  }

  override async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll();
    this.room = { seats: [], game: null };
    this.sockets.closeAll();
  }
}
