import type { View } from '../views.ts';
import { alone, automatic, type Room } from './room.ts';
import type { Rules } from './rules.ts';

export function view<G, P, T>(rules: Rules<G, P, T>, room: Room<G>, seat: number | null, online: ReadonlySet<number>): View<T> {
  return {
    you: seat,
    size: room.size,
    quick: room.quick,
    daily: room.daily?.day ?? null,
    cup: room.cup,
    past: alone(room, seat) ? room.past : null,
    seats: room.seats.map((held, index) => ({ name: held.covered ? `${held.name} (bot)` : held.name, online: automatic(held) || online.has(index), bot: automatic(held), covered: held.covered, profile: held.covered ? null : held.profile })),
    table: room.game === null ? null : rules.table(room.game, seat),
  };
}
