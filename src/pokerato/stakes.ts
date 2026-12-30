export const ENTRY = 5;
export const ROUNDS = 4;
const TWO_MELDS = 1;
const ONE_WITH_JOKER = 3;
const ONE_CLEAN = 4;

export function potOf(players: readonly { readonly bet: number }[]): number {
  return players.reduce((sum, { bet }) => sum + ENTRY + bet, 0);
}

export function extraFor(melds: number, clean: boolean): number {
  if (melds > 2) return 0;
  if (melds === 2) return TWO_MELDS;
  return clean ? ONE_CLEAN : ONE_WITH_JOKER;
}
