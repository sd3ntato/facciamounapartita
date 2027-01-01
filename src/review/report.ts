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

export interface Verdict {
  readonly grade: Grade;
  readonly cost: number;
  readonly better: Named | null;
  readonly line: readonly Shot[];
}

export interface Assignment {
  readonly game: Studied;
  readonly recordings: readonly unknown[];
  readonly you: number;
}

export type Report =
  | { readonly type: 'shots'; readonly shots: readonly Shot[]; readonly deals: readonly number[]; readonly judged: number }
  | { readonly type: 'judged'; readonly index: number; readonly chance: number; readonly verdict: Verdict | null }
  | { readonly type: 'done' };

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
  | { readonly type: 'review'; readonly assignment: Assignment }
  | { readonly type: 'attempt'; readonly trial: Trial }
  | { readonly type: 'show'; readonly request: Request };

export type Answer =
  | { readonly type: 'tried'; readonly shot: Shot; readonly state: unknown }
  | { readonly type: 'refused'; readonly reason: string }
  | { readonly type: 'shown'; readonly line: readonly Shot[] };
