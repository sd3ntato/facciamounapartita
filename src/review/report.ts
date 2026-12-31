import type { Studied } from '../game/kin.ts';
import type { AnyTable } from '../views.ts';

export const GRADES = ['best', 'good', 'inaccurate', 'mistake'] as const;
export type Grade = (typeof GRADES)[number];

export interface Named {
  readonly type: string;
  readonly cards: readonly number[];
  readonly amount: number | null;
}

export interface Shot {
  readonly seat: number;
  readonly move: Named;
  readonly before: AnyTable;
  readonly after: AnyTable;
  readonly rested: AnyTable;
}

export interface Choice {
  readonly move: Named;
  readonly grade: Grade;
  readonly cost: number;
}

export interface Exercise {
  readonly theme: string;
  readonly game: unknown;
  readonly choices: readonly Choice[];
}

export interface Position extends Exercise {
  readonly table: AnyTable;
}

export interface Theme {
  readonly id: string;
  readonly title: string;
  readonly text: string;
}

export interface Course {
  readonly themes: readonly Theme[];
  readonly positions: readonly Position[];
}

export interface Trial {
  readonly game: Studied;
  readonly state: unknown;
  readonly play: unknown;
}

export interface Request {
  readonly game: Studied;
  readonly state: unknown;
  readonly best: Named;
}

export type Errand =
  | { readonly type: 'attempt'; readonly trial: Trial }
  | { readonly type: 'show'; readonly request: Request };

export type Answer =
  | { readonly type: 'tried'; readonly shot: Shot; readonly state: unknown }
  | { readonly type: 'refused'; readonly reason: string }
  | { readonly type: 'shown'; readonly line: readonly Shot[] };
