import type { TableView } from '../../stoppa/table.ts';
import { send } from '../channel.ts';
import { FLIGHT, launch } from '../motion.ts';
import { sound } from '../sounds.ts';
import { changed, mine, shownTable } from '../store.ts';
import { stoppaTable } from './tables.ts';

let pending: number | null = null;

export function started(): number | null {
  return pending;
}

export function takeBack(): void {
  pending = null;
}

export function keepStarted(table: TableView | null, you: number | null): void {
  const waiting = pending !== null && table?.phase === 'open' && table.turn === you && table.hand?.includes(pending) === true;
  if (!waiting) takeBack();
}

export function canStart(): boolean {
  const table = shownTable();
  return table !== null && stoppaTable(table).phase === 'open' && mine() && pending === null;
}

export function startWith(card: number, from: DOMRect): void {
  if (!canStart()) {
    changed();
    return;
  }
  pending = card;
  changed();
  launch(`#run [data-card="${String(card)}"]`, from, 0);
  sound(['discard'], FLIGHT);
  send({ type: 'open', card });
}
