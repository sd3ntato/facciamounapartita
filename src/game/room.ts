export interface Seat {
  readonly name: string;
  readonly token: string;
  readonly account: string | null;
  readonly bot: boolean;
  readonly covered: boolean;
}

export const SIZES = [2, 4] as const;
export type Size = (typeof SIZES)[number];

export interface Room<Game> {
  size: Size;
  quick: boolean;
  seats: Seat[];
  game: Game | null;
}

export const MAX_SEATS = 4;
export const MIN_PLAYERS = 2;

export type Held = (seat: number) => boolean;

export function automatic(seat: Seat): boolean {
  return seat.bot || seat.covered;
}
