import { apply, secretOf, sit } from '../game/command.ts';
import type { Room } from '../game/room.ts';
import { vacate } from '../game/seats.ts';
import { fleeting, type Move, type Seating } from '../protocol.ts';
import { count } from './accounts.ts';
import type { Budget } from './budget.ts';
import { afford, altered } from './costs.ts';
import type { Env } from './env.ts';
import { save } from './keeping.ts';
import { identify } from './sessions.ts';
import type { Sockets } from './sockets.ts';
import { seatOf } from './wire.ts';

export interface Board {
  room: Room;
  readonly storage: DurableObjectStorage;
  readonly sockets: Sockets;
  readonly budget: Budget;
  readonly env: Env;
}

async function keep(board: Board, draft: Room): Promise<void> {
  await save(board.storage, draft);
  board.room = draft;
}

async function charge(board: Board, draft: Room, address: string): Promise<void> {
  await afford(board.env, address);
  await keep(board, draft);
}

export async function seat(board: Board, socket: WebSocket, order: Seating, address: string): Promise<void> {
  const account = await identify(board.env.SESSION_SECRET, order);
  const draft = structuredClone(board.room);
  const seated = sit(draft, seatOf(socket, board.room), order, account);
  const changed = altered(board.room, draft);
  if (changed) await charge(board, draft, address);
  if (seated !== null || order.type === 'resume') board.sockets.seat(socket, seated === null ? null : secretOf(draft, seated));
  if (changed || seated !== null) board.sockets.broadcast(board.room, null);
}

export async function play(board: Board, socket: WebSocket, move: Move, address: string): Promise<void> {
  const before = board.room;
  const draft = structuredClone(before);
  const held = (index: number): boolean => board.sockets.holds(draft, index, null);
  vacate(draft, held);
  apply(draft, seatOf(socket, draft), move);
  vacate(draft, held);
  if (!fleeting(move) && altered(before, draft)) await charge(board, draft, address);
  board.sockets.broadcast(draft, null);
  await count(board.env.DB, before, board.room);
}

export async function leave(board: Board, socket: WebSocket): Promise<void> {
  const draft = structuredClone(board.room);
  vacate(draft, index => board.sockets.holds(board.room, index, socket));
  if (altered(board.room, draft)) await keep(board, draft);
  board.sockets.broadcast(board.room, socket);
}
