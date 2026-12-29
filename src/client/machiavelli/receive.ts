import { HAND } from '../../machiavelli/deal.ts';
import type { TableView } from '../../machiavelli/table.ts';
import type { AnyView, View } from '../../views.ts';
import { deal } from '../dealing.ts';
import { measured } from '../landing.ts';
import { type Handed, handOver, received, settleIn } from '../laying/arriving.ts';
import { laidTable } from '../laying/laying.ts';
import { ownView } from './tables.ts';

const DEAL = 1500;

function dealt(before: TableView | null, after: TableView | null): boolean {
  if (after === null || before?.outcome === null) return false;
  return after.phase === 'play' && after.draft.length === 0 && after.players.every(({ cards }) => cards === HAND);
}

function handed(view: View<TableView>): View<Handed> {
  const { table } = view;
  return { ...view, table: table === null ? null : { ...laidTable(table), outcome: table.outcome, players: table.players } };
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const view = ownView(shown);
  const now = handed(view);
  const past = continuous === null ? null : handed(ownView(continuous));
  const { table, you } = view;
  const stock = continuous?.table?.stock ?? 0;
  const fresh = dealt(last === null ? null : ownView(last).table, table);
  const drawn = table !== null && table.stock < stock && !fresh;
  const into = drawn && past?.table && now.table !== null ? received(past.table, now.table, you, false) : [];
  const from = drawn ? measured('#stock .back') : null;
  const after = settleIn(past, now, { fresh, renewed: false, heard: drawn ? ['draw'] : [] });
  return () => {
    if (fresh && table !== null) deal(table, you, [], DEAL, 0);
    handOver(into, () => from, 0);
    after();
  };
}
