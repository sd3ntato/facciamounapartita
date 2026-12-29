export const CHIPS = 100;
export const HAND = 3;
export const ANTE = 3;
export const MOST_OWED = 30;
export const ROUNDS = 3;

export function shareOf(pot: number): number {
  return Math.floor(pot / HAND);
}

export function owedOn(pot: number): number {
  return Math.min(pot, MOST_OWED);
}
