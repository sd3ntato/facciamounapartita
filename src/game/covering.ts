import { endWithoutPeople } from './bots.ts';
import { undo } from './draw.ts';
import { entry, present, refuse } from './errors.ts';
import type { Room } from './room.ts';

export function cover(room: Room, seat: number | null, held: (seat: number) => boolean): void {
  const own = present(seat, 'prima siediti al tavolo');
  const game = present(room.game, 'la partita non è ancora iniziata');
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(entry(game.players, own, 'player').out, 'sei già fuori dalla partita');
  room.seats = room.seats.map((other, index) => (other.bot || held(index) ? other : { ...other, covered: true }));
  if (game.phase === 'play' && game.taken !== null && entry(room.seats, game.turn, 'seat').covered) room.game = undo(game, game.turn);
  endWithoutPeople(room);
}

export function uncover(room: Room, seat: number): void {
  room.seats[seat] = { ...entry(room.seats, seat, 'seat'), covered: false };
}
