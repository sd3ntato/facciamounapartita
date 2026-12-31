import { entry } from './errors.ts';

export interface Living {
  readonly lives: number;
}

export function aliveIn(players: readonly Living[]): number[] {
  return players.flatMap(({ lives }, seat) => (lives > 0 ? [seat] : []));
}

export function nextAlive({ players }: { readonly players: readonly Living[] }, seat: number): number {
  const seats = players.map((_, step) => (seat + step + 1) % players.length);
  const found = seats.find(other => entry(players, other, 'player').lives > 0);
  if (found === undefined) throw new Error('nobody is left at the table');
  return found;
}

export interface Lost {
  readonly lowest: readonly number[];
  readonly counts: boolean;
}

export function lostBy(players: readonly { lives: number }[], worthOf: (seat: number) => number): Lost {
  const alive = aliveIn(players);
  const least = Math.min(...alive.map(worthOf));
  const lowest = alive.filter(seat => worthOf(seat) === least);
  const counts = alive.some(seat => !lowest.includes(seat) || entry(players, seat, 'player').lives > 1);
  if (counts) for (const seat of lowest) entry(players, seat, 'player').lives -= 1;
  return { lowest, counts };
}
