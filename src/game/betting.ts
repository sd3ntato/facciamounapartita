import { entry, refuse } from './errors.ts';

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
export const COINS: readonly number[] = [25, 10, 5, 1];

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

function stake(player: Better, bet: number): void {
  player.chips -= bet - player.bet;
  player.bet = bet;
  player.standing = 'in';
}

export function wager(players: readonly Better[], seat: number, play: Bet): void {
  const player = entry(players, seat, 'player');
  const top = topOf(players);
  switch (play.type) {
    case 'pass': player.standing = 'out'; break;
    case 'stay':
      refuse(top === 0, 'non ha ancora puntato nessuno');
      stake(player, top);
      break;
    case 'raise':
      refuse(top + play.by > ceilingOf(players), 'così è troppo: qualcuno non potrebbe vedere');
      stake(player, top + play.by);
  }
}

export function chipsIn(amount: number, coins: readonly number[]): number[][] {
  let left = amount;
  return coins.map(value => {
    const count = Math.floor(left / value);
    left -= count * value;
    return Array.from({ length: count }, () => value);
  }).filter(pile => pile.length > 0);
}
