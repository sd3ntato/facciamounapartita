export const BEST = 5;

export interface Placed {
  readonly place: number;
  readonly name: string;
  readonly avatar: string | null;
  readonly own: number;
  readonly other: number;
  readonly yours: boolean;
}

export interface Ranking {
  readonly day: string;
  readonly place: number;
  readonly players: number;
  readonly own: number;
  readonly other: number;
  readonly margin: number;
  readonly name: string | null;
  readonly best: readonly Placed[];
}

export interface Today {
  readonly day: string;
  readonly players: number;
  readonly place: number | null;
  readonly best: readonly Placed[];
}
