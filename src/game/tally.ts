import type { Room, Seat } from './room.ts';
import type { Tally } from './rules.ts';

export type Counts = Omit<Tally, 'account'>;

interface Phased {
  readonly phase: string;
}

interface Ending {
  readonly outcome: { readonly winners: readonly number[] } | null;
}

export function tallied(seats: readonly Seat[], count: (seat: number) => Counts): Tally[] {
  return seats.flatMap((held, seat): Tally[] => {
    const { played, won, closed } = count(seat);
    const counts = { played, won: held.covered ? 0 : won, closed: held.covered ? 0 : closed };
    return held.account === null || counts.played + counts.won + counts.closed === 0 ? [] : [{ account: held.account, ...counts }];
  });
}

export function tallyOver<G extends Phased>(winnersOf: (game: G) => readonly number[]): (before: Room<G>, after: Room<G>) => Tally[] {
  return (before, after) => {
    if (after.game?.phase !== 'over' || before.game?.phase === 'over') return [];
    const winners = winnersOf(after.game);
    return tallied(after.seats, seat => ({ played: 1, won: winners.includes(seat) ? 1 : 0, closed: 0 }));
  };
}

export function winnersOf({ outcome }: Ending): readonly number[] {
  if (outcome === null) throw new Error('an ended game has no outcome');
  return outcome.winners;
}
