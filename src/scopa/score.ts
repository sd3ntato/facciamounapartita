import { card } from '../game/neapolitan.ts';
import { allied, leadersOf, sidesOf } from '../game/pairing.ts';
import type { Count, Game, Player, ScopaName } from './state.ts';

export const COINS = 0;
export const SETTEBELLO = 6;
const SUITS = 4;
const PRIME = new Map([[7, 21], [6, 18], [1, 16], [5, 15], [4, 14], [3, 13], [2, 12]]);
const FIGURE = 10;

export function targetOf(name: ScopaName): number {
  return name === 'scopone-scientifico' ? 21 : 11;
}

function primeOf(rank: number): number {
  return PRIME.get(rank) ?? FIGURE;
}

export function prime(id: number): number {
  return primeOf(card(id).rank);
}

export function primieraOf(best: readonly (number | null)[]): number | null {
  return best.reduce<number | null>((total, rank) => (total === null || rank === null ? null : total + primeOf(rank)), 0);
}

function primiera(won: readonly number[]): number | null {
  const best = new Map<number, number>();
  for (const id of won) best.set(card(id).suit, Math.max(best.get(card(id).suit) ?? 0, prime(id)));
  return best.size < SUITS ? null : [...best.values()].reduce((total, value) => total + value, 0);
}

function ahead(values: readonly (number | null)[], side: number): number {
  const own = values[side] ?? null;
  return own !== null && values.every((other, index) => index === side || other === null || other < own) ? 1 : 0;
}

export function countsOf(players: readonly Player[]): Count[] {
  const sides = sidesOf(players.length, allied);
  const piles = sides.map(seats => seats.flatMap(seat => players[seat]?.won ?? []));
  const sweeps = sides.map(seats => seats.flatMap(seat => players[seat]?.swept ?? []).length);
  const cards = piles.map(pile => pile.length);
  const coins = piles.map(pile => pile.filter(id => card(id).suit === COINS).length);
  const primes = piles.map(primiera);
  const counted = piles.map((pile, side): Count => {
    const settebello = pile.includes(SETTEBELLO);
    const swept = sweeps[side] ?? 0;
    return {
      cards: pile.length,
      coins: coins[side] ?? 0,
      settebello,
      primiera: primes[side] ?? null,
      sweeps: swept,
      points: ahead(cards, side) + ahead(coins, side) + ahead(primes, side) + (settebello ? 1 : 0) + swept,
    };
  });
  return players.map((_, seat) => {
    const found = counted[sides.findIndex(seats => seats.includes(seat))];
    if (found === undefined) throw new Error(`seat ${String(seat)} is on no side`);
    return found;
  });
}

export function settle(game: Game, name: ScopaName): void {
  const counts = countsOf(game.players);
  game.players.forEach((player, seat) => { player.score += counts[seat]?.points ?? 0; });
  const scores = game.players.map(({ score }) => score);
  const leaders = game.quick || Math.max(...scores) >= targetOf(name) ? leadersOf(scores, allied) : [];
  game.outcome = { counts, winners: leaders };
  game.phase = game.quick || leaders.length > 0 ? 'over' : 'scored';
}
