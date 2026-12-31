import { apply, secretOf, sit } from '../game/command.ts';
import { cover as coverSeats } from '../game/covering.ts';
import { entry, present, refuse } from '../game/errors.ts';
import { drafted, note, RELINQUISHED } from '../game/recording.ts';
import type { Room } from '../game/room.ts';
import { sameCards } from '../game/steps.ts';
import type { Move, Seating } from '../protocol.ts';
import { archive } from './archive.ts';
import { type Board, charge, hold, keep, show } from './board.ts';
import { afford, altered } from './costs.ts';
import { conclude, tellRanking } from './daily.ts';
import { remember } from './rewinding.ts';
import { identify } from './sessions.ts';
import { reportCup, settle } from './settling.ts';
import { seatOf } from './wire.ts';

async function recognise(db: D1Database, draft: Room<unknown>, seat: number): Promise<void> {
  const held = entry(draft.seats, seat, 'seat');
  if (held.account === null) return;
  try {
    const profile = await db.prepare('SELECT name FROM profiles WHERE account = ?').bind(held.account).first<string>('name');
    draft.seats[seat] = { ...held, profile };
  } catch (error) {
    console.error(error);
  }
}

export async function seat<G, P, T>(board: Board<G, P, T>, socket: WebSocket, order: Seating, address: string): Promise<void> {
  await afford(board.env, address);
  const account = await identify(board.env, order);
  const draft = drafted(board.room);
  const seated = sit(draft, seatOf(socket, board.room.seats), order, account, index => board.sockets.holds(board.room, index, null));
  if (seated !== null) await recognise(board.env.DB, draft, seated);
  const changed = altered(board.room, draft);
  if (changed) await keep(board, draft);
  if (seated !== null || order.type === 'resume') board.sockets.seat(socket, seated === null ? null : secretOf(draft, seated));
  if (seated !== null) await tellRanking(board);
  if (changed || seated !== null) show(board, null);
  if (seated !== null) await reportCup(board);
}

export async function play<G, P, T>(board: Board<G, P, T>, socket: WebSocket, move: Move<P>, address: string): Promise<void> {
  const before = board.room;
  const draft = drafted(before);
  const mover = seatOf(socket, draft.seats);
  apply(board.kind.rules, draft, mover, move, index => board.sockets.holds(draft, index, null));
  if (move.type === 'start' || move.type === 'next') draft.past = 0;
  else if (move.type === 'play' && mover !== null && !board.kind.fleeting(move.play)) remember(board, draft, mover, move.play);
  if (move.type === 'play' && board.kind.fleeting(move.play)) hold(board, draft);
  else if (board.unsaved || altered(before, draft)) await charge(board, draft, address);
  await conclude(board, before);
  show(board, null);
  await settle(board, before);
  await archive(board, before);
}

export async function cover<G, P, T>(board: Board<G, P, T>, socket: WebSocket, address: string): Promise<void> {
  refuse(board.room.cup !== null, 'in un torneo non gioca il bot');
  const draft = drafted(board.room);
  const mover = present(seatOf(socket, draft.seats), 'prima siediti al tavolo');
  coverSeats(board.kind.rules, draft, mover, index => board.sockets.holds(draft, index, null));
  if (!sameCards(board.room.game, draft.game)) note(draft, mover, RELINQUISHED);
  if (altered(board.room, draft)) await charge(board, draft, address);
  show(board, null);
}
