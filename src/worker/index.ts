import { TOKEN_PATTERN } from '../game/random.ts';
import type { Env } from './env.ts';

export { Table } from './table.ts';

const PREFIX = '/api/tables/';

function refusal(status: number, text: string): Response {
  return new Response(text, { status });
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    const code = url.pathname.slice(PREFIX.length);
    if (!url.pathname.startsWith(PREFIX) || !TOKEN_PATTERN.test(code)) return refusal(404, 'not found');
    if (request.headers.get('Upgrade') !== 'websocket') return refusal(426, 'expected a websocket');
    if (request.headers.get('Origin') !== url.origin) return refusal(403, 'forbidden origin');
    const address = request.headers.get('CF-Connecting-IP');
    if (address === null) throw new Error('CF-Connecting-IP is missing');
    const { success } = await env.LIMITER.limit({ key: address });
    if (!success) return refusal(429, 'too many connections, wait a minute');
    return env.TABLES.getByName(code).fetch(request);
  },
} satisfies ExportedHandler<Env>;
