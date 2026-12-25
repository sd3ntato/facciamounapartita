import { apply, secretOf, sit } from '../game/command.ts';
import { cover as coverSeats } from '../game/covering.ts';
import type { Move, Seating } from '../protocol.ts';
import { count } from './accounts.ts';
import { type Board, charge, hold, show } from './board.ts';
import { altered } from './costs.ts';
import { conclude, tellRanking } from './daily.ts';
import { remember } from './rewinding.ts';
import { identify } from './sessions.ts';
import { seatOf } from './wire.ts';

export async function seat<G, P, T>(board: Board<G, P, T>, socket: WebSocket, order: Seating, address: string): Promise<void> {
  const account = await identify(board.env.SESSION_SECRET, order);
  const draft = structuredClone(board.room);
  const seated = sit(draft, seatOf(socket, board.room), order, account, index => board.sockets.holds(board.room, index, null));
  const changed = altered(board.room, draft);
  if (changed) await charge(board, draft, address);
  if (seated !== null || order.type === 'resume') board.sockets.seat(socket, seated === null ? null : secretOf(draft, seated));
  if (seated !== null) await tellRanking(board);
  if (changed || seated !== null) show(board, null);
}

export async function play<G, P, T>(board: Board<G, P, T>, socket: WebSocket, move: Move<P>, address: string): Promise<void> {
  const before = board.room;
  const draft = structuredClone(before);
  const mover = seatOf(socket, draft);
  apply(board.kind.rules, draft, mover, move, index => board.sockets.holds(draft, index, null));
  await remember(board, draft, mover, move);
  if (move.type === 'play' && board.kind.fleeting(move.play)) hold(board, draft);
  else if (board.unsaved || altered(before, draft)) await charge(board, draft, address);
  await conclude(board, before);
  show(board, null);
  await count(board, before);
}

export async function cover<G, P, T>(board: Board<G, P, T>, socket: WebSocket, address: string): Promise<void> {
  const draft = structuredClone(board.room);
  coverSeats(board.kind.rules, draft, seatOf(socket, draft), index => board.sockets.holds(draft, index, null));
  if (altered(board.room, draft)) await charge(board, draft, address);
  show(board, null);
}
