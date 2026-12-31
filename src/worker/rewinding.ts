import { present, refuse } from '../game/errors.ts';
import { drafted, handOver, note, TAKEN_BACK } from '../game/recording.ts';
import { rewound } from '../game/replaying.ts';
import { alone, type Room } from '../game/room.ts';
import { sameCards } from '../game/steps.ts';
import { type Board, charge, show } from './board.ts';
import { seatOf } from './wire.ts';

export function remember<G, P, T>({ room: before, unsaved }: Board<G, P, T>, draft: Room<G>, seat: number, play: P): void {
  if (draft.recording === null || (!unsaved && JSON.stringify(before.game) === JSON.stringify(draft.game))) return;
  note(draft, seat, play);
  if (alone(draft, seat) && !sameCards(before.game, draft.game)) draft.past += 1;
}

export async function rewind<G, P, T>(board: Board<G, P, T>, socket: WebSocket, address: string): Promise<void> {
  const { kind, room } = board;
  const game = present(room.game, 'la partita non è ancora iniziata');
  const seat = present(seatOf(socket, room.seats), 'prima siediti al tavolo');
  refuse(!alone(room, seat), 'si annulla solo contro il computer');
  refuse(handOver(kind.rules, game), 'la mano è finita');
  refuse(room.past === 0, 'non c’è niente da annullare');
  const before = rewound(kind.rules, present(room.recording, 'non c’è niente da annullare'));
  const draft = { ...drafted(room), past: room.past - 1, game: before };
  note(draft, seat, TAKEN_BACK);
  await charge(board, draft, address);
  show(board, null);
}
