import { entry, present, refuse } from './errors.ts';
import type { Level } from './level.ts';
import { LONGEST_NAME } from './naming.ts';
import { handerOf } from './recording.ts';
import { automatic, MAX_SEATS, type Room } from './room.ts';
import type { Rules } from './rules.ts';
import { admit, welcoming } from './seats.ts';

function numbered(name: string, number: number): string {
  const suffix = ` ${String(number)}`;
  return `${name.slice(0, LONGEST_NAME - suffix.length).trimEnd()}${suffix}`;
}

export function freeName(room: Room<unknown>, wanted: string): string {
  const taken = new Set(room.seats.map(seat => seat.name.toLowerCase()));
  const names = [wanted, ...Array.from({ length: MAX_SEATS }, (_, index) => numbered(wanted, index + 2))];
  return present(names.find(name => !taken.has(name.toLowerCase())), 'il tavolo è pieno');
}

const NAMES: Readonly<Record<Level, string>> = { easy: 'Bot', medium: 'Bot medio' };

export function addBot(room: Room<unknown>, level: Level): void {
  welcoming(room);
  admit(room, freeName(room, NAMES[level]), null, level);
}

export function botPlay<G, P, T>(rules: Rules<G, P, T>, room: Room<G>, seat: number): P {
  const game = present(room.game, 'la partita non è ancora iniziata');
  if (handerOf(entry(room.seats, seat, 'seat')) === 'medium') {
    if (rules.ponder === null) throw new Error('this game has no medium bot');
    return rules.ponder(game, seat);
  }
  const people = room.seats.flatMap((held, index) => (automatic(held) ? [] : [index]));
  return rules.decide(rules.table(game, seat), seat, people);
}

export function dismissBot(room: Room<unknown>, name: string): void {
  refuse(room.game !== null, 'la partita è già iniziata');
  room.seats = room.seats.filter(seat => !seat.bot || seat.name !== name);
}

export function botTurn<G, P, T>(rules: Rules<G, P, T>, room: Room<G>): number | null {
  const seat = room.game === null ? null : rules.turn(room.game);
  return seat !== null && automatic(entry(room.seats, seat, 'seat')) ? seat : null;
}

export function othersWatch<G, P, T>(rules: Rules<G, P, T>, room: Room<G>, seat: number): boolean {
  const { game, seats } = room;
  if (game === null || !rules.opening(game)) return false;
  const others = seats.slice(1).map((_, step) => (seat - step - 1 + seats.length) % seats.length);
  const before = others.find(other => rules.active(game, other) && !rules.folded(game, other));
  return before !== undefined && seats.some((held, other) => other !== before && !automatic(held) && !rules.folded(game, other));
}

export function endWithoutPeople<G, P, T>(rules: Rules<G, P, T>, room: Room<G>): void {
  const game = room.game;
  if (game !== null && room.seats.every((held, seat) => automatic(held) || !rules.active(game, seat))) room.game = rules.unattended(game);
}
