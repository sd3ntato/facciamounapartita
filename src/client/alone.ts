import type { AnyTable, AnyView } from '../views.ts';
import { page } from './page.ts';

export type Seated = AnyView & { readonly you: number; readonly table: AnyTable };

export function accompanied(view: AnyView): boolean {
  return view.seats.some(({ bot, online }, seat) => online && !bot && seat !== view.you);
}

export function onlyBots({ seats, you }: AnyView): boolean {
  return you !== null && seats.every(({ bot, covered }, seat) => (bot && !covered) || seat === you);
}

export function withBots(view: AnyView | null): view is Seated {
  if (typeof view?.you !== 'number' || view.table === null || view.daily !== null) return false;
  return !page().look(view.table).over && onlyBots(view);
}
