import type { Level } from './level.ts';
import type { Recording } from './recording.ts';

export interface Seat {
  readonly name: string;
  readonly token: string;
  readonly account: string | null;
  readonly profile: string | null;
  readonly bot: boolean;
  readonly level: Level | null;
  readonly covered: boolean;
}

export const SIZES = [2, 3, 4, 5] as const;
export type Size = (typeof SIZES)[number];

export function sizeOf(value: string): Size {
  const found = SIZES.find(size => String(size) === value);
  if (found === undefined) throw new Error(`${value} is not a table size`);
  return found;
}

export interface Daily {
  readonly id: string;
  readonly day: string;
  readonly seed: string;
  shuffles: number;
}

export interface RoomCup {
  readonly id: string;
  readonly title: string;
  readonly closed: boolean;
}

export interface Room<Game> {
  size: Size;
  quick: boolean;
  daily: Daily | null;
  cup: RoomCup | null;
  past: number;
  seats: Seat[];
  game: Game | null;
  recording: Recording<Game> | null;
  hands: string[];
}

export const MAX_SEATS = 5;
export const MIN_PLAYERS = 2;

export type Held = (seat: number) => boolean;

export function automatic(seat: Seat): boolean {
  return seat.bot || seat.covered;
}

export function alone({ daily, seats }: Room<unknown>, seat: number | null): boolean {
  return seat !== null && daily === null && seats.every(({ bot }, index) => bot || index === seat);
}
