export const FEWEST_ENTRANTS = 2;
export const MOST_ENTRANTS = 32;

export interface Pairing<P> {
  readonly round: number;
  readonly slot: number;
  readonly one: P | null;
  readonly other: P | null;
}

export interface Played<P> extends Pairing<P> {
  readonly winner: P | null;
  readonly done: boolean;
}

export function firstRound<P>(entrants: readonly P[]): Pairing<P>[] {
  const places = 2 ** Math.ceil(Math.log2(entrants.length));
  return Array.from({ length: places / 2 }, (_, slot) => ({ round: 1, slot, one: entrants[slot] ?? null, other: entrants[places - 1 - slot] ?? null }));
}

export function lastRound(ties: readonly Pairing<unknown>[]): number {
  return Math.log2(ties.filter(({ round }) => round === 1).length) + 1;
}

export function upcoming<P>(ties: readonly Played<P>[]): Pairing<P>[] {
  const at = (round: number, slot: number): Played<P> | undefined => ties.find(tie => tie.round === round && tie.slot === slot);
  return ties.flatMap(({ round, slot, done, winner }): Pairing<P>[] => {
    if (slot % 2 === 1 || !done || at(round + 1, slot / 2) !== undefined) return [];
    const beside = at(round, slot + 1);
    return beside?.done === true ? [{ round: round + 1, slot: slot / 2, one: winner, other: beside.winner }] : [];
  });
}

export function finalOf<P>(ties: readonly Played<P>[]): Played<P> | null {
  const last = lastRound(ties);
  return ties.find(({ round, done }) => round === last && done) ?? null;
}
