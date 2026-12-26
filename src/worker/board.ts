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

const SIGNED = 'signed';
const PASSED = 'passed';

export function awaited<G, P, T>({ rules }: Kind<G, P, T>, { game, seats }: Room<G>): (number | null)[] {
  if (game === null) return [];
  return rules.over(game) ? seats.flatMap((_, seat) => (rules.agreed(game, seat) ? [] : [seat])) : [rules.turn(game)];
}

async function note<G, P, T>({ kind, storage, room }: Board<G, P, T>, draft: Room<G>): Promise<void> {
  const begun = draft.game !== null && !kind.rules.over(draft.game) && (room.game === null || kind.rules.over(room.game));
  if (begun) await storage.put(SIGNED, draft.seats.map(({ account }) => account));
  if (draft.cup !== null && (begun || String(awaited(kind, draft)) !== String(awaited(kind, room)))) await storage.put(PASSED, Date.now());
}

export async function signedAtStart<G, P, T>({ storage }: Board<G, P, T>, accounts: readonly string[]): Promise<boolean> {
  return String(await storage.get<(string | null)[]>(SIGNED)) === String(accounts);
}

export async function passedAt<G, P, T>({ storage }: Board<G, P, T>): Promise<number> {
  return await storage.get<number>(PASSED) ?? 0;
}

export async function keep<G, P, T>(board: Board<G, P, T>, draft: Room<G>): Promise<void> {
  await save(board.kind.rules, board.storage, draft);
  await note(board, draft);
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
