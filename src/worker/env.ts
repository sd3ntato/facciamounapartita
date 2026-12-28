import type { AssoQueue, AssoTable, BriscolaQueue, BriscolaTable, BurracoQueue, BurracoTable, ChiamataQueue, ChiamataTable, CirullaQueue, CirullaTable, PerdereQueue, PerdereTable, Queue, RaminoQueue, RaminoTable, RubamazzoQueue, RubamazzoTable, ScopaQueue, ScopaTable, ScoponeQueue, ScoponeTable, StoppaQueue, StoppaTable, Table, TressetteQueue, TressetteTable } from './tables.ts';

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
  readonly ASSO_TABLES: DurableObjectNamespace<AssoTable>;
  readonly ASSO_QUEUE: DurableObjectNamespace<AssoQueue>;
  readonly PERDERE_TABLES: DurableObjectNamespace<PerdereTable>;
  readonly PERDERE_QUEUE: DurableObjectNamespace<PerdereQueue>;
  readonly SCOPONE_TABLES: DurableObjectNamespace<ScoponeTable>;
  readonly SCOPONE_QUEUE: DurableObjectNamespace<ScoponeQueue>;
  readonly RAMINO_TABLES: DurableObjectNamespace<RaminoTable>;
  readonly RAMINO_QUEUE: DurableObjectNamespace<RaminoQueue>;
  readonly STOPPA_TABLES: DurableObjectNamespace<StoppaTable>;
  readonly STOPPA_QUEUE: DurableObjectNamespace<StoppaQueue>;
  readonly CHIAMATA_TABLES: DurableObjectNamespace<ChiamataTable>;
  readonly CHIAMATA_QUEUE: DurableObjectNamespace<ChiamataQueue>;
  readonly CIRULLA_TABLES: DurableObjectNamespace<CirullaTable>;
  readonly CIRULLA_QUEUE: DurableObjectNamespace<CirullaQueue>;
  readonly RUBAMAZZO_TABLES: DurableObjectNamespace<RubamazzoTable>;
  readonly RUBAMAZZO_QUEUE: DurableObjectNamespace<RubamazzoQueue>;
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
