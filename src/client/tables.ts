import type { GameName } from '../game/rules.ts';
import type { AnyTable, AnyView, View } from '../views.ts';

type Playing<T extends AnyTable, G extends GameName> = T extends AnyTable ? (G extends T['game'] ? T : never) : never;

export type TableOf<G extends GameName> = Playing<AnyTable, G>;

function belongs<G extends GameName>(table: AnyTable, game: G): table is TableOf<G> {
  return table.game === game;
}

export function tableOf<G extends GameName>(game: G, table: AnyTable): TableOf<G> {
  if (!belongs(table, game)) throw new Error(`a ${table.game} table is not a ${game} one`);
  return table;
}

export function viewOf<G extends GameName>(game: G, view: AnyView): View<TableOf<G>> {
  return { ...view, table: view.table === null ? null : tableOf(game, view.table) };
}

export function tableIn<G extends GameName>(game: G, view: AnyView | null): TableOf<G> | null {
  return view === null ? null : viewOf(game, view).table;
}
