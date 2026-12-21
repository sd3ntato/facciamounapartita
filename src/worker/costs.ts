import { refuse } from '../game/errors.ts';
import type { Room } from '../game/room.ts';
import type { Env } from './env.ts';

export function altered(before: Room, after: Room): boolean {
  return JSON.stringify(before) !== JSON.stringify(after);
}

export async function afford(env: Env, address: string): Promise<void> {
  const { success } = await env.MOVES.limit({ key: address });
  refuse(!success, 'troppe mosse in poco tempo, aspetta un attimo');
}
