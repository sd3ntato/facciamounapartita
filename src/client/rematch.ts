import type { AnyView, SeatView } from '../views.ts';
import { listed } from './listing.ts';

function present({ seats }: AnyView, ready: readonly number[], asked: boolean): string[] {
  return seats.filter(({ bot, online }, seat) => !bot && online && ready.includes(seat) === asked).map(({ name }) => name);
}

export function asked(view: AnyView, ready: readonly number[]): boolean {
  return view.you !== null && !ready.includes(view.you) && present(view, ready, true).length > 0;
}

export function awaited(view: AnyView, ready: readonly number[]): readonly string[] {
  return view.you !== null && ready.includes(view.you) ? present(view, ready, false) : [];
}

function answers(view: AnyView, ready: readonly number[]): string {
  if (ready.length === 0) return '';
  const asking = present(view, ready, true);
  if (asked(view, ready)) return `${listed(asking)} ${asking.length === 1 ? 'vuole' : 'vogliono'} la rivincita`;
  if (view.you !== null) return '';
  const missing = present(view, ready, false);
  return missing.length === 0 ? '' : `${missing.length === 1 ? 'manca' : 'mancano'} ${listed(missing)}`;
}

function gone({ covered, online }: SeatView): boolean {
  return covered || !online;
}

function warning(view: AnyView, ready: readonly number[]): string {
  const { seats, you } = view;
  if (you === null || view.cup !== null || !seats.some(gone)) return '';
  return ready.includes(you) && awaited(view, ready).length === 0 ? 'qualcuno è uscito: premi di nuovo rivincita per tornare in sala' : 'qualcuno è uscito: con la rivincita si torna in sala';
}

export function rematch(view: AnyView, ready: readonly number[]): string {
  return [answers(view, ready), warning(view, ready)].filter(line => line !== '').join('\n');
}
