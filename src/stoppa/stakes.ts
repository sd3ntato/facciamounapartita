export const DEALS = [3, 3, 3, 1] as const;
const SMALL = 1;
const BIG = 6;
export const ENTRY = SMALL * DEALS.length + BIG;
const FOR_TWO = 2;

export function isBig(contest: number): boolean {
  return contest === DEALS.length;
}

export function potOf(contest: number, seats: number): number {
  return seats * (isBig(contest) ? BIG : SMALL);
}

export function owedFor(cards: number): number {
  return FOR_TWO * Math.floor(cards / 2);
}
