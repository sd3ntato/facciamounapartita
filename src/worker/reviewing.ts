import { present, refuse } from '../game/errors.ts';
import { bluffed, studied } from '../game/kin.ts';
import { handOver } from '../game/recording.ts';
import { alone } from '../game/room.ts';
import type { Board } from './board.ts';
import { seatOf, send } from './wire.ts';

export function review<G, P, T>({ kind, room }: Board<G, P, T>, socket: WebSocket): void {
  const seat = present(seatOf(socket, room.seats), 'prima siediti al tavolo');
  const game = present(room.game, 'la partita non è ancora iniziata');
  refuse(!handOver(kind.rules, game), 'la mano non è finita');
  refuse(room.daily !== null, 'la sfida del giorno è uguale per tutti: non si può rivedere');
  refuse(!studied(kind.name), 'qui decide la fortuna: non c’è niente da rivedere');
  refuse(bluffed(kind.name) && !alone(room, seat), 'così si vedrebbe chi ha bluffato: si rivede solo contro il computer');
  send(socket, { type: 'recording', recording: present(room.recording, 'questa mano non è stata registrata') });
}
