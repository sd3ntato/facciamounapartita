import { present, refuse } from '../game/errors.ts';
import { bluffed, studied } from '../game/kin.ts';
import { alone } from '../game/room.ts';
import { filed } from './archive.ts';
import type { Board } from './board.ts';
import { seatOf, send } from './wire.ts';

export async function review<G, P, T>({ env, kind, room }: Board<G, P, T>, socket: WebSocket): Promise<void> {
  const seat = present(seatOf(socket, room.seats), 'prima siediti al tavolo');
  const game = present(room.game, 'la partita non è ancora iniziata');
  refuse(!kind.rules.over(game), 'la partita non è finita');
  refuse(room.daily !== null, 'la sfida del giorno è uguale per tutti: non si può rivedere');
  refuse(!studied(kind.name), 'qui decide la fortuna: non c’è niente da rivedere');
  refuse(bluffed(kind.name) && !alone(room, seat), 'così si vedrebbe chi ha bluffato: si rivede solo contro il computer');
  const last = present(room.recording, 'questa partita non è stata registrata');
  send(socket, { type: 'recordings', recordings: [...await filed<G>(env.DB, room.hands), last] });
}
