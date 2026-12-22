import type { AnyView, SeatView } from '../../views.ts';
import { listed } from '../listing.ts';

function answers({ seats, you }: AnyView, ready: readonly number[]): string {
  if (ready.length === 0) return '';
  const present = (asked: boolean): string[] => seats.filter(({ bot, online }, seat) => !bot && online && ready.includes(seat) === asked).map(({ name }) => name);
  const asking = present(true);
  const missing = present(false);
  if (you !== null && !ready.includes(you)) return asking.length === 0 ? '' : `${listed(asking)} ${asking.length === 1 ? 'vuole' : 'vogliono'} la rivincita`;
  return missing.length === 0 ? '' : `${missing.length === 1 ? 'manca' : 'mancano'} ${listed(missing)}`;
}

function gone({ covered, online }: SeatView): boolean {
  return covered || !online;
}

export function rematch(view: AnyView, ready: readonly number[]): string {
  const warning = view.you !== null && view.seats.some(gone) ? 'qualcuno è uscito: con la rivincita si torna in sala' : '';
  return [answers(view, ready), warning].filter(line => line !== '').join('\n');
}
