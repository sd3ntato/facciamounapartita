import type { TableView as BologneseTable } from './bolognese/table.ts';
import type { TableView as TarocchinoTable } from './tarocchino/table.ts';
import type { TableView as BeloteTable } from './belote/table.ts';
import type { TableView as TerziglioTable } from './terziglio/table.ts';
import type { TableView as TelesinaTable } from './telesina/table.ts';
import type { TableView as ZecchinettaTable } from './zecchinetta/table.ts';
import type { TableView as TrentunoTable } from './petrangola/table.ts';
import type { TableView as PeppaTable } from './peppa/table.ts';
import type { TableView as AsinoTable } from './asino/table.ts';
import type { TableView as BestiaTable } from './bestia/table.ts';
import type { TableView as PokeratoTable } from './pokerato/table.ts';
import type { TableView as DubitoTable } from './dubito/table.ts';
import type { TableView as CucuTable } from './cucu/table.ts';
import type { TableView as SevenTable } from './seven/table.ts';
import type { TableView as BriscolaTable } from './briscola/table.ts';
import type { TableView as BurracoTable } from './burraco/table.ts';
import type { TableView as ChiamataTable } from './chiamata/table.ts';
import type { TableView as FairTable } from './fair/table.ts';
import type { TableView as CanastaTable } from './canasta/table.ts';
import type { TableView as MachiavelliTable } from './machiavelli/table.ts';
import type { TableView as MarafoneTable } from './marafone/table.ts';
import type { TableView as PinnacolaTable } from './pinnacola/table.ts';
import type { RoomCup, Size } from './game/room.ts';
import type { TableView as RubamazzoTable } from './rubamazzo/table.ts';
import type { TableView as ScalaTable } from './scala40/table.ts';
import type { TableView as ScopaTable } from './scopa/table.ts';
import type { TableView as StoppaTable } from './stoppa/table.ts';
import type { TableView as TressetteTable } from './tressette/table.ts';

export interface SeatView {
  readonly name: string;
  readonly online: boolean;
  readonly bot: boolean;
  readonly covered: boolean;
  readonly profile: string | null;
}

export type AnyTable = ScalaTable | BriscolaTable | ScopaTable | BurracoTable | TressetteTable | StoppaTable | ChiamataTable | RubamazzoTable | FairTable | MachiavelliTable | PinnacolaTable | CanastaTable | MarafoneTable | BestiaTable | PokeratoTable | DubitoTable | CucuTable | PeppaTable | TrentunoTable | ZecchinettaTable | TelesinaTable | TerziglioTable | BologneseTable | BeloteTable | TarocchinoTable | SevenTable | AsinoTable;

export interface View<Table> {
  readonly you: number | null;
  readonly size: Size;
  readonly quick: boolean;
  readonly daily: string | null;
  readonly cup: RoomCup | null;
  readonly past: number | null;
  readonly seats: readonly SeatView[];
  readonly table: Table | null;
}

export type AnyView = View<AnyTable>;
