import { apply, secretOf, sit } from '../game/command.ts';
import { cover as coverSeats } from '../game/covering.ts';
import { vacate } from '../game/seats.ts';
import type { Move, Seating } from '../protocol.ts';
import { count } from './accounts.ts';
import { type Board, charge, hold, keep, show } from './board.ts';
import { altered } from './costs.ts';
import { identify } from './sessions.ts';
import { seatOf } from './wire.ts';

export async function seat<G, P, T>(board: Board<G, P, T>, socket: WebSocket, order: Seating, address: string): Promise<void> {
  const account = await identify(board.env.SESSION_SECRET, order);
  const draft = structuredClone(board.room);
  const seated = sit(draft, seatOf(socket, board.room), order, account);
  const changed = altered(board.room, draft);
  if (changed) await charge(board, draft, address);
  if (seated !== null || order.type === 'resume') board.sockets.seat(socket, seated === null ? null : secretOf(draft, seated));
  if (changed || seated !== null) show(board, null);
}

export async function play<G, P, T>(board: Board<G, P, T>, socket: WebSocket, move: Move<P>, address: string): Promise<void> {
  const before = board.room;
  const draft = structuredClone(before);
  const held = (index: number): boolean => board.sockets.holds(draft, index, null);
  vacate(draft, held);
  apply(board.kind.rules, draft, seatOf(socket, draft), move, held);
  vacate(draft, held);
  if (move.type === 'play' && board.kind.fleeting(move.play)) hold(board, draft);
  else if (board.unsaved || altered(before, draft)) await charge(board, draft, address);
  show(board, null);
  await count(board, before);
}

export async function cover<G, P, T>(board: Board<G, P, T>, socket: WebSocket, address: string): Promise<void> {
  const draft = structuredClone(board.room);
  coverSeats(board.kind.rules, draft, seatOf(socket, draft), index => board.sockets.holds(draft, index, null));
  if (altered(board.room, draft)) await charge(board, draft, address);
  show(board, null);
}

export async function leave<G, P, T>(board: Board<G, P, T>, socket: WebSocket): Promise<void> {
  const draft = structuredClone(board.room);
  vacate(draft, index => board.sockets.holds(board.room, index, socket));
  if (altered(board.room, draft)) await keep(board, draft);
  show(board, socket);
}
