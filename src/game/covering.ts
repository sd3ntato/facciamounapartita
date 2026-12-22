import { entry, present, refuse } from './errors.ts';
import type { Held, Room } from './room.ts';
import type { Rules } from './rules.ts';

export function cover<G, P, T>(rules: Rules<G, P, T>, room: Room<G>, seat: number | null, held: Held): void {
  const own = present(seat, 'prima siediti al tavolo');
  const game = present(room.game, 'la partita non è ancora iniziata');
  refuse(rules.over(game), 'la partita è finita');
  refuse(!rules.active(game, own), 'sei già fuori dalla partita');
  room.seats = room.seats.map((other, index) => (other.bot || held(index) || !rules.active(game, index) ? other : { ...other, covered: true }));
  const turn = rules.turn(game);
  if (turn !== null && entry(room.seats, turn, 'seat').covered) room.game = rules.relinquish(game);
}

export function uncover(room: Room<unknown>, seat: number): void {
  room.seats[seat] = { ...entry(room.seats, seat, 'seat'), covered: false };
}
