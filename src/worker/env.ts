import type { BriscolaQueue, BriscolaTable, Queue, ScopaQueue, ScopaTable, Table } from './tables.ts';

export interface Env {
  readonly TABLES: DurableObjectNamespace<Table>;
  readonly QUEUE: DurableObjectNamespace<Queue>;
  readonly BRISCOLA_TABLES: DurableObjectNamespace<BriscolaTable>;
  readonly BRISCOLA_QUEUE: DurableObjectNamespace<BriscolaQueue>;
  readonly SCOPA_TABLES: DurableObjectNamespace<ScopaTable>;
  readonly SCOPA_QUEUE: DurableObjectNamespace<ScopaQueue>;
  readonly LIMITER: RateLimit;
  readonly MOVES: RateLimit;
  readonly VISITS: RateLimit;
  readonly DB: D1Database;
  readonly SESSION_SECRET: string | undefined;
}
