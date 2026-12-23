import type { Room } from '../game/room.ts';
import type { Budget } from './budget.ts';
import { afford, altered } from './costs.ts';
import type { Env } from './env.ts';
import { save } from './keeping.ts';
import type { Kind } from './kind.ts';
import type { Sockets } from './sockets.ts';

export interface Board<G, P, T> {
  room: Room<G>;
  unsaved: boolean;
  readonly kind: Kind<G, P, T>;
  readonly storage: DurableObjectStorage;
  readonly sockets: Sockets;
  readonly budget: Budget;
  readonly talks: Budget;
  readonly env: Env;
}

export async function keep<G, P, T>(board: Board<G, P, T>, draft: Room<G>): Promise<void> {
  await save(board.kind.rules, board.storage, draft);
  board.room = draft;
  board.unsaved = false;
}

export function hold<G, P, T>(board: Board<G, P, T>, draft: Room<G>): void {
  board.unsaved ||= altered(board.room, draft);
  board.room = draft;
}

export async function charge<G, P, T>(board: Board<G, P, T>, draft: Room<G>, address: string): Promise<void> {
  await afford(board.env, address);
  await keep(board, draft);
}

export function show<G, P, T>({ kind, room, sockets }: Board<G, P, T>, leaving: WebSocket | null): void {
  sockets.broadcast(kind.rules, room, leaving);
}
