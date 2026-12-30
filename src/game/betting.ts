import { entry } from './errors.ts';

export type Standing = 'waiting' | 'in' | 'out';

export interface Better {
  chips: number;
  bet: number;
  standing: Standing;
}

type Seen = Readonly<Better>;

export const CHIPS = 100;
export const RAISES = [1, 5, 10] as const;
export type Raise = (typeof RAISES)[number];
export type Bet = { readonly type: 'pass' | 'stay' } | { readonly type: 'raise'; readonly by: Raise };

const CEILING = 24;
const VALUES = [25, 10, 5, 1] as const;

export function afterDealer({ dealer, players }: { readonly dealer: number; readonly players: readonly unknown[] }): number[] {
  return players.map((_, step) => (dealer + step + 1) % players.length);
}

export function topOf(players: readonly Seen[]): number {
  return Math.max(...players.map(({ bet }) => bet));
}

export function ceilingOf(players: readonly Seen[]): number {
  return Math.min(CEILING, ...players.filter(({ standing }) => standing !== 'out').map(({ chips, bet }) => chips + bet));
}

export function contenders(players: readonly Seen[]): number[] {
  return players.flatMap(({ standing }, seat) => (standing === 'out' ? [] : [seat]));
}

export function nextBetter(players: readonly Seen[], seat: number): number | null {
  const staying = contenders(players);
  const top = topOf(players);
  return players.map((_, step) => (seat + step + 1) % players.length).find(other => staying.includes(other) && (top === 0 || entry(players, other, 'player').bet < top)) ?? null;
}

export function stake(player: Better, bet: number): void {
  player.chips -= bet - player.bet;
  player.bet = bet;
  player.standing = 'in';
}

export function chipsIn(amount: number): number[][] {
  let left = amount;
  return VALUES.map(value => {
    const count = Math.floor(left / value);
    left -= count * value;
    return Array.from({ length: count }, () => value);
  }).filter(pile => pile.length > 0);
}
