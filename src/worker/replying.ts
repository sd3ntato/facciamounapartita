import { GameError } from '../game/errors.ts';
import { Refused } from './requests.ts';

export function failure(error: unknown, misplayed: number): Response {
  if (error instanceof Refused) return new Response(error.message, { status: error.status });
  if (error instanceof GameError) return new Response(error.message, { status: misplayed });
  throw error;
}

export async function answer<T>(misplayed: number, work: () => Promise<T>): Promise<Response> {
  try {
    return Response.json(await work(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return failure(error, misplayed);
  }
}
