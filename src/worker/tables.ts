import type { Play as BolognesePlay } from '../bolognese/moves.ts';
import type { Game as BologneseGame } from '../bolognese/state.ts';
import type { TableView as BologneseView } from '../bolognese/table.ts';
import type { Play as TarocchinoPlay } from '../tarocchino/moves.ts';
import type { Game as TarocchinoGame } from '../tarocchino/state.ts';
import type { TableView as TarocchinoView } from '../tarocchino/table.ts';
import type { Play as BelotePlay } from '../belote/moves.ts';
import type { Game as BeloteGame } from '../belote/state.ts';
import type { TableView as BeloteView } from '../belote/table.ts';
import type { Play as TerziglioPlay } from '../terziglio/moves.ts';
import type { Game as TerziglioGame } from '../terziglio/state.ts';
import type { TableView as TerziglioView } from '../terziglio/table.ts';
import type { Play as TelesinaPlay } from '../telesina/moves.ts';
import type { Game as TelesinaGame } from '../telesina/state.ts';
import type { TableView as TelesinaView } from '../telesina/table.ts';
import type { Play as ZecchinettaPlay } from '../zecchinetta/moves.ts';
import type { Game as ZecchinettaGame } from '../zecchinetta/state.ts';
import type { TableView as ZecchinettaView } from '../zecchinetta/table.ts';
import type { Play as TrentunoPlay } from '../petrangola/moves.ts';
import type { Game as TrentunoGame } from '../petrangola/state.ts';
import type { TableView as TrentunoView } from '../petrangola/table.ts';
import type { Play as PeppaPlay } from '../peppa/moves.ts';
import type { Game as PeppaGame } from '../peppa/state.ts';
import type { TableView as PeppaView } from '../peppa/table.ts';
import type { Play as AsinoPlay } from '../asino/moves.ts';
import type { Game as AsinoGame } from '../asino/state.ts';
import type { TableView as AsinoView } from '../asino/table.ts';
import type { Play as BriscolaPlay } from '../briscola/moves.ts';
import type { Game as BriscolaGame } from '../briscola/state.ts';
import type { TableView as BriscolaView } from '../briscola/table.ts';
import type { Play as BurracoPlay } from '../burraco/moves.ts';
import type { Game as BurracoGame } from '../burraco/state.ts';
import type { TableView as BurracoView } from '../burraco/table.ts';
import type { Play as ChiamataPlay } from '../chiamata/moves.ts';
import type { Game as ChiamataGame } from '../chiamata/state.ts';
import type { TableView as ChiamataView } from '../chiamata/table.ts';
import type { Guest } from '../game/gathering.ts';
import type { Size } from '../game/room.ts';
import type { Play as RaminoPlay } from '../ramino/moves.ts';
import type { Play } from '../scala40/moves.ts';
import type { Game } from '../scala40/state.ts';
import type { TableView } from '../scala40/table.ts';
import type { Play as ScopaPlay } from '../scopa/moves.ts';
import type { Game as ScopaGame } from '../scopa/state.ts';
import type { TableView as ScopaView } from '../scopa/table.ts';
import type { Play as StoppaPlay } from '../stoppa/moves.ts';
import type { Game as StoppaGame } from '../stoppa/state.ts';
import type { TableView as StoppaView } from '../stoppa/table.ts';
import type { Play as TressettePlay } from '../tressette/moves.ts';
import type { Game as TressetteGame } from '../tressette/state.ts';
import type { TableView as TressetteView } from '../tressette/table.ts';
import type { Play as RubamazzoPlay } from '../rubamazzo/moves.ts';
import type { Game as RubamazzoGame } from '../rubamazzo/state.ts';
import type { TableView as RubamazzoView } from '../rubamazzo/table.ts';
import type { Play as FieraPlay } from '../fair/moves.ts';
import type { Game as FieraGame } from '../fair/state.ts';
import type { TableView as FieraView } from '../fair/table.ts';
import type { Play as CanastaPlay } from '../canasta/moves.ts';
import type { Game as CanastaGame } from '../canasta/state.ts';
import type { TableView as CanastaView } from '../canasta/table.ts';
import type { Play as PinnacolaPlay } from '../pinnacola/moves.ts';
import type { Game as PinnacolaGame } from '../pinnacola/state.ts';
import type { TableView as PinnacolaView } from '../pinnacola/table.ts';
import type { Play as MachiavelliPlay } from '../machiavelli/moves.ts';
import type { Game as MachiavelliGame } from '../machiavelli/state.ts';
import type { TableView as MachiavelliView } from '../machiavelli/table.ts';
import type { Play as BestiaPlay } from '../bestia/moves.ts';
import type { Game as BestiaGame } from '../bestia/state.ts';
import type { TableView as BestiaView } from '../bestia/table.ts';
import type { Play as PokeratoPlay } from '../pokerato/moves.ts';
import type { Game as PokeratoGame } from '../pokerato/state.ts';
import type { TableView as PokeratoView } from '../pokerato/table.ts';
import type { Play as DubitoPlay } from '../dubito/moves.ts';
import type { Game as DubitoGame } from '../dubito/state.ts';
import type { TableView as DubitoView } from '../dubito/table.ts';
import type { Play as CucuPlay } from '../cucu/moves.ts';
import type { Game as CucuGame } from '../cucu/state.ts';
import type { TableView as CucuView } from '../cucu/table.ts';
import type { Play as SevenPlay } from '../seven/moves.ts';
import type { Game as SevenGame } from '../seven/state.ts';
import type { TableView as SevenView } from '../seven/table.ts';
import type { Play as MarafonePlay } from '../marafone/moves.ts';
import type { Game as MarafoneGame } from '../marafone/state.ts';
import type { TableView as MarafoneView } from '../marafone/table.ts';
import { BRISCOLA_KIND } from './briscola.ts';
import { BURRACO_KIND } from './burraco.ts';
import { CHIAMATA_KIND } from './chiamata.ts';
import { ASINO_KIND, UOMO_NERO_KIND } from './asino.ts';
import { PEPPA_KIND } from './peppa.ts';
import { TRENTUNO_KIND } from './petrangola.ts';
import { ZECCHINETTA_KIND } from './zecchinetta.ts';
import { TELESINA_KIND } from './telesina.ts';
import { BOLOGNESE_KIND } from './bolognese.ts';
import { TERZIGLIO_KIND } from './terziglio.ts';
import { BELOTE_KIND } from './belote.ts';
import { TAROCCHINO_KIND } from './tarocchino.ts';
import type { Env } from './env.ts';
import { RUBAMAZZO_KIND } from './rubamazzo.ts';
import { FIERA_KIND } from './fiera.ts';
import { CANASTA_KIND } from './canasta.ts';
import { PINELLA_KIND, PINNACOLA_KIND } from './pinnacola.ts';
import { MACHIAVELLI_KIND } from './machiavelli.ts';
import { BESTIA_KIND } from './bestia.ts';
import { POKERATO_KIND } from './pokerato.ts';
import { DUBITO_KIND } from './dubito.ts';
import { CUCU_KIND } from './cucu.ts';
import { SEVEN_KIND } from './seven.ts';
import { MARAFONE_KIND } from './marafone.ts';
import { WaitingRoom } from './queue.ts';
import { RAMINO_KIND } from './ramino.ts';
import { SCALA40_KIND } from './scala40.ts';
import { ASSO_KIND, CIRULLA_KIND, SCOPA_KIND, SCOPONE_KIND, QUINDICI_KIND } from './scopa.ts';
import { STOPPA_KIND } from './stoppa.ts';
import { GameTable } from './table.ts';
import { PERDERE_KIND, TRESSETTE_KIND } from './tressette.ts';

export class Table extends GameTable<Game, Play, TableView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, SCALA40_KIND);
  }
}

export class BriscolaTable extends GameTable<BriscolaGame, BriscolaPlay, BriscolaView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, BRISCOLA_KIND);
  }
}

export class ScopaTable extends GameTable<ScopaGame, ScopaPlay, ScopaView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, SCOPA_KIND);
  }
}

export class BurracoTable extends GameTable<BurracoGame, BurracoPlay, BurracoView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, BURRACO_KIND);
  }
}

export class TressetteTable extends GameTable<TressetteGame, TressettePlay, TressetteView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, TRESSETTE_KIND);
  }
}

export class AssoTable extends GameTable<ScopaGame, ScopaPlay, ScopaView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, ASSO_KIND);
  }
}

export class PerdereTable extends GameTable<TressetteGame, TressettePlay, TressetteView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, PERDERE_KIND);
  }
}

export class ScoponeTable extends GameTable<ScopaGame, ScopaPlay, ScopaView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, SCOPONE_KIND);
  }
}

export class RaminoTable extends GameTable<Game, RaminoPlay, TableView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, RAMINO_KIND);
  }
}

export class StoppaTable extends GameTable<StoppaGame, StoppaPlay, StoppaView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, STOPPA_KIND);
  }
}

export class ChiamataTable extends GameTable<ChiamataGame, ChiamataPlay, ChiamataView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, CHIAMATA_KIND);
  }
}

export class CirullaTable extends GameTable<ScopaGame, ScopaPlay, ScopaView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, CIRULLA_KIND);
  }
}

export class RubamazzoTable extends GameTable<RubamazzoGame, RubamazzoPlay, RubamazzoView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, RUBAMAZZO_KIND);
  }
}

export class FieraTable extends GameTable<FieraGame, FieraPlay, FieraView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, FIERA_KIND);
  }
}

export class CanastaTable extends GameTable<CanastaGame, CanastaPlay, CanastaView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, CANASTA_KIND);
  }
}

export class PinnacolaTable extends GameTable<PinnacolaGame, PinnacolaPlay, PinnacolaView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, PINNACOLA_KIND);
  }
}

export class MachiavelliTable extends GameTable<MachiavelliGame, MachiavelliPlay, MachiavelliView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, MACHIAVELLI_KIND);
  }
}

export class BestiaTable extends GameTable<BestiaGame, BestiaPlay, BestiaView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, BESTIA_KIND);
  }
}

export class MarafoneTable extends GameTable<MarafoneGame, MarafonePlay, MarafoneView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, MARAFONE_KIND);
  }
}

export class SevenTable extends GameTable<SevenGame, SevenPlay, SevenView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, SEVEN_KIND);
  }
}

export class CucuTable extends GameTable<CucuGame, CucuPlay, CucuView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, CUCU_KIND);
  }
}

export class DubitoTable extends GameTable<DubitoGame, DubitoPlay, DubitoView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, DUBITO_KIND);
  }
}

export class PinellaTable extends GameTable<PinnacolaGame, PinnacolaPlay, PinnacolaView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, PINELLA_KIND);
  }
}

export class PokeratoTable extends GameTable<PokeratoGame, PokeratoPlay, PokeratoView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, POKERATO_KIND);
  }
}

export class Queue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.TABLES.getByName(code).gather(guests, size, null);
  }
}

export class BriscolaQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.BRISCOLA_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class ScopaQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.SCOPA_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class BurracoQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.BURRACO_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class TressetteQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.TRESSETTE_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class AssoQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.ASSO_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class PerdereQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.PERDERE_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class ScoponeQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.SCOPONE_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class RaminoQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.RAMINO_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class StoppaQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.STOPPA_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class ChiamataQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.CHIAMATA_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class CirullaQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.CIRULLA_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class RubamazzoQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.RUBAMAZZO_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class FieraQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.FIERA_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class CanastaQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.CANASTA_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class PinnacolaQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.PINNACOLA_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class MachiavelliQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.MACHIAVELLI_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class BestiaQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.BESTIA_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class MarafoneQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.MARAFONE_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class QuindiciTable extends GameTable<ScopaGame, ScopaPlay, ScopaView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, QUINDICI_KIND);
  }
}

export class AsinoTable extends GameTable<AsinoGame, AsinoPlay, AsinoView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, ASINO_KIND);
  }
}

export class UomoNeroTable extends GameTable<AsinoGame, AsinoPlay, AsinoView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, UOMO_NERO_KIND);
  }
}

export class PeppaTable extends GameTable<PeppaGame, PeppaPlay, PeppaView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, PEPPA_KIND);
  }
}

export class TrentunoTable extends GameTable<TrentunoGame, TrentunoPlay, TrentunoView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, TRENTUNO_KIND);
  }
}

export class ZecchinettaTable extends GameTable<ZecchinettaGame, ZecchinettaPlay, ZecchinettaView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, ZECCHINETTA_KIND);
  }
}

export class TelesinaTable extends GameTable<TelesinaGame, TelesinaPlay, TelesinaView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, TELESINA_KIND);
  }
}

export class TerziglioTable extends GameTable<TerziglioGame, TerziglioPlay, TerziglioView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, TERZIGLIO_KIND);
  }
}

export class BologneseTable extends GameTable<BologneseGame, BolognesePlay, BologneseView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, BOLOGNESE_KIND);
  }
}

export class BeloteTable extends GameTable<BeloteGame, BelotePlay, BeloteView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, BELOTE_KIND);
  }
}

export class TarocchinoTable extends GameTable<TarocchinoGame, TarocchinoPlay, TarocchinoView> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env, TAROCCHINO_KIND);
  }
}

export class SevenQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.SEVEN_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class CucuQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.CUCU_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class DubitoQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.DUBITO_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class PinellaQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.PINELLA_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class PokeratoQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.POKERATO_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class QuindiciQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.QUINDICI_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class AsinoQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.ASINO_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class UomoNeroQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.UOMO_NERO_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class PeppaQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.PEPPA_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class TrentunoQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.TRENTUNO_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class ZecchinettaQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.ZECCHINETTA_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class TelesinaQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.TELESINA_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class TerziglioQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.TERZIGLIO_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class BologneseQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.BOLOGNESE_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class BeloteQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.BELOTE_TABLES.getByName(code).gather(guests, size, null);
  }
}

export class TarocchinoQueue extends WaitingRoom {
  protected override gather(code: string, guests: readonly Guest[], size: Size): Promise<string[]> {
    return this.env.TAROCCHINO_TABLES.getByName(code).gather(guests, size, null);
  }
}
