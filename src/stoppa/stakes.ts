export const CHIPS = 100;
export const DEALS = [3, 3, 3, 1] as const;
const SMALL = 1;
const BIG = 6;
export const ENTRY = SMALL * DEALS.length + BIG;
export const CEILING = 24;
const FOR_TWO = 2;
const VALUES = [25, 10, 5, 1] as const;

export function isBig(contest: number): boolean {
  return contest === DEALS.length;
}

export function potOf(contest: number, seats: number): number {
  return seats * (isBig(contest) ? BIG : SMALL);
}

export function owedFor(cards: number): number {
  return FOR_TWO * Math.floor(cards / 2);
}

export function chipsIn(amount: number): number[][] {
  let left = amount;
  return VALUES.map(value => {
    const count = Math.floor(left / value);
    left -= count * value;
    return Array.from({ length: count }, () => value);
  }).filter(pile => pile.length > 0);
}
