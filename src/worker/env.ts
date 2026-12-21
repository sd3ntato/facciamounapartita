import type { Table } from './table.ts';

export interface Env {
  readonly TABLES: DurableObjectNamespace<Table>;
  readonly LIMITER: RateLimit;
  readonly MOVES: RateLimit;
  readonly DB: D1Database;
  readonly SESSION_SECRET: string | undefined;
}
