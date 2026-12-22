import type { TableView } from '../../briscola/table.ts';
import { send } from '../channel.ts';
import { FLIGHT, launch } from '../motion.ts';
import { sound } from '../sounds.ts';
import { changed, mine, shownTable } from '../store.ts';
import { tableOf } from '../tables.ts';

let pending: number | null = null;

export function thrown(): number | null {
  return pending;
}

export function takeBack(): void {
  pending = null;
}

export function keepThrown(table: TableView | null, you: number | null): void {
  const waiting = pending !== null && table?.phase === 'play' && table.turn === you && table.hand?.includes(pending) === true;
  if (!waiting) takeBack();
}

export function canThrow(): boolean {
  const table = shownTable();
  return table !== null && tableOf('briscola', table).phase === 'play' && mine() && pending === null;
}

export function throwCard(id: number, from: DOMRect): void {
  if (!canThrow()) {
    changed();
    return;
  }
  pending = id;
  changed();
  launch(`#trick [data-card="${String(id)}"]`, from, 0);
  sound(['discard'], FLIGHT);
  send({ type: 'throw', card: id });
}
