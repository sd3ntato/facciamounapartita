import { present, refuse } from '../game/errors.ts';
import { alone, type Room } from '../game/room.ts';
import { sameCards } from '../game/steps.ts';
import type { Move } from '../protocol.ts';
import { type Board, charge, show } from './board.ts';
import { seatOf } from './wire.ts';

function keyOf(step: number): string {
  return `past ${String(step)}`;
}

export async function remember<G, P, T>({ room, storage }: Board<G, P, T>, draft: Room<G>, seat: number | null, move: Move<P>): Promise<void> {
  if (move.type === 'start' || move.type === 'next') draft.past = 0;
  if (move.type !== 'play' || !alone(draft, seat) || sameCards(room.game, draft.game)) return;
  await storage.put(keyOf(draft.past), room.game);
  draft.past += 1;
}

export async function rewind<G, P, T>(board: Board<G, P, T>, socket: WebSocket, address: string): Promise<void> {
  const { kind, room, storage } = board;
  const game = present(room.game, 'la partita non è ancora iniziata');
  refuse(!alone(room, seatOf(socket, room)), 'si annulla solo contro il computer');
  refuse(kind.rules.turn(game) === null && kind.rules.rest(game) === null, 'la mano è finita');
  refuse(room.past === 0, 'non c’è niente da annullare');
  const past = room.past - 1;
  const before = await storage.get<G>(keyOf(past));
  if (before === undefined) throw new Error(`the table lost its step ${String(past)}`);
  await charge(board, kind.mended({ ...structuredClone(room), past, game: before }), address);
  show(board, null);
}
