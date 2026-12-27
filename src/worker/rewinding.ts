import { present, refuse } from '../game/errors.ts';
import { drafted, handOver, note, TAKEN_BACK } from '../game/recording.ts';
import { alone, type Room } from '../game/room.ts';
import { sameCards } from '../game/steps.ts';
import type { Move } from '../protocol.ts';
import { type Board, charge, show } from './board.ts';
import { seatOf } from './wire.ts';

function keyOf(step: number): string {
  return `past ${String(step)}`;
}

export async function remember<G, P, T>({ kind: { fleeting }, room, storage }: Board<G, P, T>, draft: Room<G>, seat: number | null, move: Move<P>): Promise<void> {
  if (move.type === 'start' || move.type === 'next') draft.past = 0;
  if (move.type !== 'play' || seat === null || fleeting(move.play) || sameCards(room.game, draft.game)) return;
  note(draft, seat, move.play);
  if (!alone(draft, seat)) return;
  await storage.put(keyOf(draft.past), room.game);
  draft.past += 1;
}

export async function rewind<G, P, T>(board: Board<G, P, T>, socket: WebSocket, address: string): Promise<void> {
  const { kind, room, storage } = board;
  const game = present(room.game, 'la partita non è ancora iniziata');
  const seat = present(seatOf(socket, room), 'prima siediti al tavolo');
  refuse(!alone(room, seat), 'si annulla solo contro il computer');
  refuse(handOver(kind.rules, game), 'la mano è finita');
  refuse(room.past === 0, 'non c’è niente da annullare');
  const past = room.past - 1;
  const before = await storage.get<G>(keyOf(past));
  if (before === undefined) throw new Error(`the table lost its step ${String(past)}`);
  const draft = kind.mended({ ...drafted(room), past, game: before });
  note(draft, seat, TAKEN_BACK);
  await charge(board, draft, address);
  show(board, null);
}
