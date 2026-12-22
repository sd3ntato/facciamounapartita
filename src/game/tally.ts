import type { Seat } from './room.ts';
import type { Tally } from './rules.ts';

export type Counts = Omit<Tally, 'account'>;

export function tallied(seats: readonly Seat[], count: (seat: number) => Counts): Tally[] {
  return seats.flatMap((held, seat): Tally[] => {
    const { played, won, closed } = count(seat);
    const counts = { played, won: held.covered ? 0 : won, closed: held.covered ? 0 : closed };
    return held.account === null || counts.played + counts.won + counts.closed === 0 ? [] : [{ account: held.account, ...counts }];
  });
}
