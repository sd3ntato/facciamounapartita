import { apply, secretOf, sit } from '../game/command.ts';
import { GameError } from '../game/errors.ts';
import type { Room } from '../game/room.ts';
import { stand } from '../game/seats.ts';
import type { Move, Seating } from '../protocol.ts';
import { count } from './accounts.ts';
import type { Env } from './env.ts';
import { save } from './keeping.ts';
import { accountOf, sessionKey } from './sessions.ts';
import type { Sockets } from './sockets.ts';
import { seatOf } from './wire.ts';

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

async function identify(board: Board, order: Seating): Promise<string | null> {
  if (order.session === null) return null;
  try {
    return await accountOf(order.session, sessionKey(board.env.SESSION_SECRET));
  } catch (error) {
    if (error instanceof GameError && order.type === 'resume' && order.token !== null) return null;
    throw error;
  }
}

export async function seat(board: Board, socket: WebSocket, order: Seating): Promise<void> {
  const account = await identify(board, order);
  const draft = structuredClone(board.room);
  const seated = sit(draft, seatOf(socket, board.room), order, account);
  const altered = JSON.stringify(draft) !== JSON.stringify(board.room);
  if (altered) await keep(board, draft);
  if (seated !== null || order.type === 'resume') board.sockets.seat(socket, seated === null ? null : secretOf(draft, seated));
  if (altered || seated !== null) board.sockets.broadcast(board.room, null);
}

export async function play(board: Board, socket: WebSocket, move: Move): Promise<void> {
  const before = board.room;
  const draft = structuredClone(before);
  apply(draft, seatOf(socket, before), move);
  await keep(board, draft);
  board.sockets.broadcast(board.room, null);
  await count(board.env.DB, before, draft);
}

export async function leave(board: Board, socket: WebSocket): Promise<void> {
  const seated = seatOf(socket, board.room);
  const draft = structuredClone(board.room);
  if (seated !== null && !board.sockets.holds(board.room, seated, socket) && stand(draft, seated)) await keep(board, draft);
  board.sockets.broadcast(board.room, socket);
}
