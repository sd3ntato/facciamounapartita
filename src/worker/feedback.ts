import { GameError } from '../game/errors.ts';
import type { Env } from './env.ts';
import { opinion } from './opinion.ts';
import { bodyOf, Refused } from './requests.ts';

export async function keepFeedback(request: Request, env: Env): Promise<Response> {
  try {
    const { game, device, text } = opinion(await bodyOf(request));
    await env.DB.prepare('INSERT INTO feedback (at, game, device, text) VALUES (?, ?, ?, ?)').bind(Date.now(), game, device, text).run();
  } catch (error) {
    if (error instanceof Refused) return new Response(error.message, { status: error.status });
    if (error instanceof GameError) return new Response(error.message, { status: 400 });
    throw error;
  }
  return new Response(null, { status: 204 });
}
