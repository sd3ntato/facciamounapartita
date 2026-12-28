import type { Bond } from '../game/pairing.ts';
import type { TableView } from './table.ts';

export function partnerFor({ hand, called, partner }: TableView, seat: number | null): number | null {
  return seat !== null && called !== null && hand?.includes(called) === true ? seat : partner;
}

export function bondIn(table: TableView, seat: number): Bond {
  const calling = [table.best?.seat ?? null, partnerFor(table, seat)];
  return (one, other) => one === other || calling.includes(one) === calling.includes(other);
}
