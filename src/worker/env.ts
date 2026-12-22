import type { Queue } from './queue.ts';
import type { Table } from './table.ts';

export interface Env {
  readonly TABLES: DurableObjectNamespace<Table>;
  readonly QUEUE: DurableObjectNamespace<Queue>;
  readonly LIMITER: RateLimit;
  readonly MOVES: RateLimit;
  readonly VISITS: RateLimit;
  readonly DB: D1Database;
  readonly SESSION_SECRET: string | undefined;
}
