import type { Move, Seating } from '../protocol.ts';
import { addBot, dismissBot, endWithoutPeople } from './bots.ts';
import { uncover } from './covering.ts';
import { entry, present, refuse } from './errors.ts';
import { record } from './recording.ts';
import { type Shuffle, shuffled, shuffledAs } from './random.ts';
import { automatic, type Held, type Room } from './room.ts';
import type { Rules } from './rules.ts';
import { claim, fitting, join, pace, partner, resize, resume, unseat, vacate } from './seats.ts';

function seated(draft: Room<unknown>, seat: number | null, order: Seating, account: string | null, held: Held): number | null {
  if (seat !== null) {
    refuse(order.type === 'join', 'sei già seduto al tavolo');
    return claim(draft, seat, account);
  }
  if (order.type === 'join') return join(draft, order.name, account, held);
  return resume(draft, order.token, account);
}

export function sit(draft: Room<unknown>, seat: number | null, order: Seating, account: string | null, held: Held): number | null {
  const index = seated(draft, seat, order, account, held);
  if (index !== null) uncover(draft, index);
  return index;
}

function shuffleOf({ daily }: Room<unknown>): Shuffle {
  if (daily === null) return shuffled;
  return items => {
    daily.shuffles += 1;
    return shuffledAs(items, `${daily.seed} ${String(daily.shuffles)}`);
  };
}

export function start<G, P, T>(rules: Rules<G, P, T>, room: Room<G>): void {
  if (room.game !== null) return;
  fitting(rules.seats, room.seats.length);
  record(room, rules.begin(room.seats.length, room.quick, shuffleOf(room)), []);
}

function next<G, P, T>(rules: Rules<G, P, T>, room: Room<G>, seat: number, held: Held): void {
  const { game } = room;
  if (game === null) return;
  if (!rules.over(game)) {
    record(room, rules.next(game, shuffleOf(room)), room.recording === null ? room.hands : [...room.hands, room.recording.id]);
    return;
  }
  refuse(room.daily !== null, 'la sfida del giorno si gioca una volta sola');
  const agreed = rules.agree(game, seat);
  if (room.seats.some((other, index) => !automatic(other) && (room.cup !== null || held(index)) && !rules.agreed(agreed, index))) {
    room.game = agreed;
    return;
  }
  const seats = room.seats.length;
  room.game = null;
  if (room.cup === null) vacate(room, held);
  if (room.seats.length === seats) record(room, rules.again(game, shuffleOf(room)), []);
}

export function apply<G, P, T>(rules: Rules<G, P, T>, draft: Room<G>, seat: number | null, move: Move<P>, held: Held): void {
  const mover = present(seat, 'prima siediti al tavolo');
  refuse(draft.cup !== null && move.type !== 'play' && move.type !== 'next', 'in un torneo il tavolo non si cambia');
  refuse(draft.cup?.closed === true, 'la partita è già decisa');
  switch (move.type) {
    case 'bot':
      refuse(move.level === 'medium' && rules.ponder === null, 'qui il bot medio non c’è ancora');
      addBot(draft, move.level);
      return;
    case 'leave': unseat(draft, mover); return;
    case 'dismiss': dismissBot(draft, move.name); return;
    case 'size': resize(draft, move.size, rules.seats); return;
    case 'quick': pace(draft, move.quick); return;
    case 'partner': partner(draft, mover, move.name); return;
    case 'start': start(rules, draft); break;
    case 'next': next(rules, draft, mover, held); break;
    case 'play': draft.game = rules.play(present(draft.game, 'la partita non è ancora iniziata'), mover, move.play);
  }
  endWithoutPeople(rules, draft);
}

export function secretOf(room: Room<unknown>, seat: number): string {
  return entry(room.seats, seat, 'seat').token;
}
