import type { Pointer } from '../pointers.ts';
import type { Command } from '../protocol.ts';
import type { Connection } from './socket.ts';
import { store } from './store.ts';
import { acted } from './studying.ts';

export const LIVE_EVERY = 100;

let connection: Connection | null = null;

export function useConnection(opened: Connection): void {
  connection = opened;
}

function open(): Connection {
  if (connection === null) throw new Error('no table connection is open');
  return connection;
}

export function send(command: Command): boolean {
  store.notice = null;
  const sent = open().send(command);
  if (sent) acted(command);
  return sent;
}

export function offer(pointer: Pointer): void {
  open().offer({ type: 'cursor', pointer });
}
