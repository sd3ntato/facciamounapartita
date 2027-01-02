import type { GameName } from './rules.ts';

export const PAIRED = 4;
const SINGLE: readonly GameName[] = ['scala40', 'tressette-a-perdere', 'ramino', 'stoppa', 'briscola-in-5', 'rubamazzo', 'la-fiera', 'machiavelli', 'bestia', 'sette-e-mezzo', 'cucu', 'dubito', 'ramino-pokerato', 'asino', 'uomo-nero', 'peppa-tencia', 'trentuno', 'zecchinetta', 'telesina', 'terziglio', 'terziglio-bolognese'];

export type Bond = (one: number, other: number, seats: number) => boolean;

export const allied: Bond = (one, other, seats) => one === other || (seats === PAIRED && (one - other) % 2 === 0);

export const single: Bond = (one, other) => one === other;

export function bondOf(game: GameName): Bond {
  return SINGLE.includes(game) ? single : allied;
}

export function paired(game: GameName): boolean {
  return bondOf(game) === allied;
}

export function together(own: readonly number[]): number[] {
  return own.map((_, seat) => own.reduce((total, points, other) => total + (allied(seat, other, own.length) ? points : 0), 0));
}

export function sidesOf(seats: number, bond: Bond): number[][] {
  const all = Array.from({ length: seats }, (_, seat) => seat);
  return all.map(seat => all.filter(other => bond(seat, other, seats))).filter(([first], seat) => first === seat);
}

export function foremost(points: readonly number[]): number[] {
  const best = Math.max(...points);
  return points.flatMap((own, seat) => (own === best ? [seat] : []));
}

export function leadersOf(points: readonly number[], bond: Bond): number[] {
  const leaders = foremost(points);
  const [first] = leaders;
  if (first === undefined) throw new Error('nobody has played');
  return leaders.every(seat => bond(first, seat, points.length)) ? leaders : [];
}
