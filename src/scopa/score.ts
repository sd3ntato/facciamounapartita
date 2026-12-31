import { card, RANKS } from '../game/neapolitan.ts';
import { allied, leadersOf, sidesOf } from '../game/pairing.ts';
import type { Count, Game, Player, ScopaName } from './state.ts';

export const COINS = 0;
export const SETTEBELLO = 6;
const SUITS = 4;
const PRIME = new Map([[7, 21], [6, 18], [1, 16], [5, 15], [4, 14], [3, 13], [2, 12]]);
const FIGURE = 10;
const TARGETS: Readonly<Record<ScopaName, number>> = { scopa: 11, 'asso-piglia-tutto': 11, 'scopone-scientifico': 21, cirulla: 51, 'scopa-a-15': 11 };
const SHORTEST = 3;
const LONGEST = 6;
const GREAT = [8, 9, 10] as const;
const FOR_GREAT = 5;

export function targetOf(name: ScopaName): number {
  return TARGETS[name];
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

function smallOf(coins: readonly number[]): number {
  const missing = Array.from({ length: LONGEST }, (_, index) => index + 1).findIndex(rank => !coins.includes(rank));
  const length = missing < 0 ? LONGEST : missing;
  return length < SHORTEST ? 0 : length;
}

function greatOf(coins: readonly number[]): number {
  return GREAT.every(rank => coins.includes(rank)) ? FOR_GREAT : 0;
}

export function countsOf(players: readonly Player[], name: ScopaName): Count[] {
  const sides = sidesOf(players.length, allied);
  const piles = sides.map(seats => seats.flatMap(seat => players[seat]?.won ?? []));
  const sweeps = sides.map(seats => seats.reduce((sum, seat) => sum + (players[seat]?.swept.length ?? 0) + (players[seat]?.bonus ?? 0), 0));
  const cards = piles.map(pile => pile.length);
  const coinRanks = piles.map(pile => pile.filter(id => card(id).suit === COINS).map(id => card(id).rank));
  const coins = coinRanks.map(ranks => ranks.length);
  const primes = piles.map(primiera);
  const counted = piles.map((pile, side): Count => {
    const settebello = pile.includes(SETTEBELLO);
    const swept = sweeps[side] ?? 0;
    const [small, great] = name === 'cirulla' ? [smallOf(coinRanks[side] ?? []), greatOf(coinRanks[side] ?? [])] : [0, 0];
    return {
      cards: pile.length,
      coins: coins[side] ?? 0,
      settebello,
      primiera: primes[side] ?? null,
      sweeps: swept,
      small,
      great,
      points: ahead(cards, side) + ahead(coins, side) + ahead(primes, side) + (settebello ? 1 : 0) + swept + small + great,
    };
  });
  return players.map((_, seat) => {
    const found = counted[sides.findIndex(seats => seats.includes(seat))];
    if (found === undefined) throw new Error(`seat ${String(seat)} is on no side`);
    return found;
  });
}

export function coup(counts: readonly Count[], name: ScopaName): number[] {
  return name === 'cirulla' ? counts.flatMap(({ coins }, seat) => (coins === RANKS ? [seat] : [])) : [];
}

function leading({ players, quick }: Game, name: ScopaName): number[] {
  const scores = players.map(({ score }) => score);
  return quick || Math.max(...scores) >= targetOf(name) ? leadersOf(scores, allied) : [];
}

export function settle(game: Game, name: ScopaName): void {
  const counts = countsOf(game.players, name);
  game.players.forEach((player, seat) => { player.score += counts[seat]?.points ?? 0; });
  const sweeping = coup(counts, name);
  const leaders = sweeping.length > 0 ? sweeping : leading(game, name);
  game.outcome = { counts, winners: leaders };
  game.phase = game.quick || leaders.length > 0 ? 'over' : 'scored';
}
