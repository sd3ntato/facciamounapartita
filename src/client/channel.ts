import type { Command } from '../protocol.ts';

let sender: ((command: Command) => void) | null = null;

export function useSender(send: (command: Command) => void): void {
  sender = send;
}

export function send(command: Command): void {
  if (sender === null) throw new Error('no table connection is open');
  sender(command);
}
