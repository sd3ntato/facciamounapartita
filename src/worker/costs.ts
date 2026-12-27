import { refuse } from '../game/errors.ts';
import type { Room } from '../game/room.ts';
import type { Env } from './env.ts';

export function altered(before: Room<unknown>, after: Room<unknown>): boolean {
  return JSON.stringify({ ...before, recording: null }) !== JSON.stringify({ ...after, recording: null });
}

export async function affordable(env: Env, address: string): Promise<boolean> {
  const { success } = await env.MOVES.limit({ key: address });
  return success;
}

export async function afford(env: Env, address: string): Promise<void> {
  refuse(!await affordable(env, address), 'troppe mosse in poco tempo, aspetta un attimo');
}
