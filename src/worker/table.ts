import { DurableObject } from 'cloudflare:workers';
import { GameError, invalid } from '../game/errors.ts';
import { MAX_MESSAGE } from '../protocol.ts';
import type { Env } from './env.ts';
import { emptyRoom, load } from './keeping.ts';
import { CLOSED_FOR_FLOODING, overspent } from './budget.ts';
import { type Board, leave, play, seat } from './moves.ts';
import { command } from './parse.ts';
import { Sockets } from './sockets.ts';
import { addressOf } from './wire.ts';

export class Table extends DurableObject<Env> {
  private readonly board: Board;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.board = { room: emptyRoom(), storage: ctx.storage, sockets: new Sockets(ctx), env };
    void ctx.blockConcurrencyWhile(async () => {
      this.board.room = await load(ctx.storage);
    });
  }

  override fetch(request: Request): Response {
    const address = request.headers.get('CF-Connecting-IP');
    if (address === null) throw new Error('CF-Connecting-IP is missing');
    if (this.board.sockets.full(address)) return new Response('this table has too many connections', { status: 429 });
    const client = this.board.sockets.open(address);
    this.board.sockets.broadcast(this.board.room, null);
    return new Response(null, { status: 101, webSocket: client });
  }

  override async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
    try {
      const address = addressOf(this.ctx, socket);
      if (overspent(address, Date.now())) {
        socket.close(CLOSED_FOR_FLOODING, 'troppi messaggi');
        return;
      }
      if (typeof message !== 'string' || message.length > MAX_MESSAGE) throw invalid();
      const order = command(message);
      if (order.type === 'cursor') this.board.sockets.relay(socket, order.pointer, this.board.room);
      else if (order.type === 'join' || order.type === 'resume') await seat(this.board, socket, order);
      else await play(this.board, socket, order, address);
    } catch (error) {
      if (!(error instanceof GameError)) console.error(error);
      this.board.sockets.tell(socket, error instanceof GameError ? error.message : 'errore interno, riprova');
    }
  }

  override async webSocketClose(socket: WebSocket): Promise<void> {
    await leave(this.board, socket);
  }

  override async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll();
    this.board.room = emptyRoom();
    this.board.sockets.closeAll();
  }
}
