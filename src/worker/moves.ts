import { apply, secretOf, sit } from '../game/command.ts';
import type { Room } from '../game/room.ts';
import type { Move, Seating } from '../protocol.ts';
import { count } from './accounts.ts';
import type { Env } from './env.ts';
import { save } from './keeping.ts';
import { accountOf, sessionKey } from './sessions.ts';
import type { Sockets } from './sockets.ts';

export interface Board {
  room: Room;
  readonly storage: DurableObjectStorage;
  readonly sockets: Sockets;
  readonly env: Env;
}

async function keep(board: Board, draft: Room): Promise<void> {
  await save(board.storage, draft);
  board.room = draft;
}

export async function seat(board: Board, socket: WebSocket, order: Seating): Promise<void> {
  const account = order.session === null ? null : await accountOf(order.session, sessionKey(board.env.SESSION_SECRET));
  const draft = structuredClone(board.room);
  const seated = sit(draft, board.sockets.seatOf(socket), order, account);
  await keep(board, draft);
  if (seated !== null) board.sockets.seat(socket, seated, secretOf(draft, seated));
  board.sockets.broadcast(board.room, null);
}

export async function play(board: Board, socket: WebSocket, move: Move): Promise<void> {
  const before = board.room;
  const draft = structuredClone(before);
  apply(draft, board.sockets.seatOf(socket), move);
  await keep(board, draft);
  board.sockets.broadcast(board.room, null);
  await count(board.env.DB, before, draft);
}
