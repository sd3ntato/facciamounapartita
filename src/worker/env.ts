import type { BriscolaQueue, BriscolaTable, BurracoQueue, BurracoTable, Queue, ScopaQueue, ScopaTable, Table, TressetteQueue, TressetteTable } from './tables.ts';

export interface Env {
  readonly TABLES: DurableObjectNamespace<Table>;
  readonly QUEUE: DurableObjectNamespace<Queue>;
  readonly BRISCOLA_TABLES: DurableObjectNamespace<BriscolaTable>;
  readonly BRISCOLA_QUEUE: DurableObjectNamespace<BriscolaQueue>;
  readonly SCOPA_TABLES: DurableObjectNamespace<ScopaTable>;
  readonly SCOPA_QUEUE: DurableObjectNamespace<ScopaQueue>;
  readonly BURRACO_TABLES: DurableObjectNamespace<BurracoTable>;
  readonly BURRACO_QUEUE: DurableObjectNamespace<BurracoQueue>;
  readonly TRESSETTE_TABLES: DurableObjectNamespace<TressetteTable>;
  readonly TRESSETTE_QUEUE: DurableObjectNamespace<TressetteQueue>;
  readonly LIMITER: RateLimit;
  readonly MOVES: RateLimit;
  readonly VISITS: RateLimit;
  readonly COMMUNITY: RateLimit;
  readonly OPINIONS: RateLimit;
  readonly VERSION: WorkerVersionMetadata;
  readonly ASSETS: Fetcher;
  readonly DB: D1Database;
  readonly SESSION_SECRET: string | undefined;
}
