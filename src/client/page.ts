import type { Advice, Naming } from '../game/advice.ts';
import { type Studied, studied } from '../game/kin.ts';
import type { GameName } from '../game/rules.ts';
import type { AnyTable, AnyView } from '../views.ts';
import type { Milestone } from './milestones.ts';
import type { Order } from './ordering.ts';
import type { Lesson } from './primer/lesson.ts';
import type { Spot, Target } from './target.ts';

export interface Picture {
  readonly src: string;
  readonly alt: string;
}

export interface SeatLook {
  readonly cards: number;
  readonly detail: string;
  readonly out: boolean;
  readonly won: number;
  readonly swept: readonly number[];
  readonly shown: readonly number[];
}

export interface Look {
  readonly turn: number | null;
  readonly over: boolean;
  readonly places: readonly SeatLook[];
}

export interface Lengths {
  readonly quick: string;
  readonly full: string;
}

export interface Situation {
  readonly asked: string;
  readonly context: string;
}

export interface Page {
  readonly game: GameName;
  readonly lengths: Lengths | null;
  readonly leveled: boolean;
  readonly lesson: Lesson | null;
  readonly deck: readonly { readonly id: number }[];
  readonly picture: (id: number) => Picture;
  readonly weight: (id: number, order: Order) => number;
  readonly spotAt: (x: number, y: number, id: number, carried: DOMRect) => Spot | null;
  readonly drop: (id: number, target: Target, from: DOMRect) => boolean;
  readonly tap: (id: number, from: DOMRect) => void;
  readonly kept: (table: AnyTable) => string | null;
  readonly look: (table: AnyTable) => Look;
  readonly arrive: (view: AnyView, before: AnyView | null, continuous: AnyView | null) => () => void;
  readonly rejected: (reason: string) => void;
  readonly paint: (view: AnyView, table: AnyTable) => void;
  readonly advise: (table: AnyTable, seat: number, naming: Naming) => Advice;
  readonly note: (view: AnyView, table: AnyTable) => string;
  readonly situation: ((view: AnyView, table: AnyTable) => Situation) | null;
  readonly reached: (before: AnyTable, after: AnyTable, view: AnyView) => Milestone[];
}

let current: Page | null = null;

export function usePage(page: Page): void {
  current = page;
}

export function page(): Page {
  if (current === null) throw new Error('no game has opened the page');
  return current;
}

export function studiedGame(): Studied {
  const { game } = page();
  if (!studied(game)) throw new Error(`${game} is only luck: there is nothing to study`);
  return game;
}
