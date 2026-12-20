import type { Command, Pointer } from '../protocol.ts';
import type { Connection } from './socket.ts';

export const LIVE_EVERY = 100;

let connection: Connection | null = null;

export function useConnection(opened: Connection): void {
  connection = opened;
}

function open(): Connection {
  if (connection === null) throw new Error('no table connection is open');
  return connection;
}

export function send(command: Command): void {
  open().send(command);
}

export function offer(pointer: Pointer): void {
  open().offer({ type: 'cursor', pointer });
}
