import { apply, secretOf, sit } from '../game/command.ts';
import { cover as coverSeats } from '../game/covering.ts';
import { vacate } from '../game/seats.ts';
import { fleeting, type Move, type Seating } from '../protocol.ts';
import { count } from './accounts.ts';
import { type Board, charge, hold, keep } from './board.ts';
import { altered } from './costs.ts';
import { identify } from './sessions.ts';
import { seatOf } from './wire.ts';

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
  if (fleeting(move)) hold(board, draft);
  else if (board.unsaved || altered(before, draft)) await charge(board, draft, address);
  board.sockets.broadcast(board.room, null);
  await count(board.env.DB, before, board.room);
}

export async function cover(board: Board, socket: WebSocket, address: string): Promise<void> {
  const before = board.room;
  const draft = structuredClone(before);
  coverSeats(draft, seatOf(socket, draft), index => board.sockets.holds(draft, index, null));
  if (altered(before, draft)) await charge(board, draft, address);
  board.sockets.broadcast(board.room, null);
  await count(board.env.DB, before, board.room);
}

export async function leave(board: Board, socket: WebSocket): Promise<void> {
  const draft = structuredClone(board.room);
  vacate(draft, index => board.sockets.holds(board.room, index, socket));
  if (altered(board.room, draft)) await keep(board, draft);
  board.sockets.broadcast(board.room, socket);
}
