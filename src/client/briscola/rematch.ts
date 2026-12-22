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

function warning({ seats, you }: AnyView, ready: readonly number[], answered: string): string {
  if (you === null || !seats.some(gone)) return '';
  return ready.includes(you) && answered === '' ? 'qualcuno è uscito: premi di nuovo rivincita per tornare in sala' : 'qualcuno è uscito: con la rivincita si torna in sala';
}

export function rematch(view: AnyView, ready: readonly number[]): string {
  const answered = answers(view, ready);
  return [answered, warning(view, ready, answered)].filter(line => line !== '').join('\n');
}
