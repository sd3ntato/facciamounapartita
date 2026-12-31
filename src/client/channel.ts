import type { Pointer } from '../pointers.ts';
import type { Command, Cursor, Message } from '../protocol.ts';
import type { AnyTable } from '../views.ts';
import type { Connection } from './socket.ts';
import { store } from './store.ts';
import { acted } from './studying.ts';

export const LIVE_EVERY = 200;

export type TableConnection = Connection<Command | Cursor, Message<AnyTable>>;

let connection: TableConnection | null = null;

export function useConnection(opened: TableConnection): void {
  connection = opened;
}

function open(): TableConnection {
  if (connection === null) throw new Error('no table connection is open');
  return connection;
}

let diverted: ((command: Command) => void) | null = null;

export function divert(take: (command: Command) => void): void {
  diverted = take;
}

export function send(command: Command): boolean {
  store.notice = null;
  if (diverted !== null) {
    diverted(command);
    return true;
  }
  const sent = open().send(command);
  if (sent) acted(command);
  return sent;
}

export function offer(pointer: Pointer): void {
  if (diverted !== null) return;
  open().offer({ type: 'cursor', pointer });
}
