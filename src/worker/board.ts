import type { Room } from '../game/room.ts';
import type { Budget } from './budget.ts';
import { afford, altered } from './costs.ts';
import type { Env } from './env.ts';
import { save } from './keeping.ts';
import type { Sockets } from './sockets.ts';

export interface Board {
  room: Room;
  unsaved: boolean;
  readonly storage: DurableObjectStorage;
  readonly sockets: Sockets;
  readonly budget: Budget;
  readonly env: Env;
}

export async function keep(board: Board, draft: Room): Promise<void> {
  await save(board.storage, draft);
  board.room = draft;
  board.unsaved = false;
}

export function hold(board: Board, draft: Room): void {
  board.unsaved ||= altered(board.room, draft);
  board.room = draft;
}

export async function charge(board: Board, draft: Room, address: string): Promise<void> {
  await afford(board.env, address);
  await keep(board, draft);
}
