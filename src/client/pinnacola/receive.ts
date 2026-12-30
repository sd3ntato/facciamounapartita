import { HAND } from '../../pinnacola/deal.ts';
import type { TableView } from '../../pinnacola/table.ts';
import type { Variant } from '../../pinnacola/variant.ts';
import type { AnyView } from '../../views.ts';
import { deal } from '../dealing.ts';
import { measured } from '../landing.ts';
import { handOver, received, settleIn } from '../laying/arriving.ts';
import { foldSpread, spreadOpen } from '../laying/spread.ts';
import { ownView } from './tables.ts';

const DEAL = 1500;

export function dealt(before: TableView | null, after: TableView | null): boolean {
  if (after === null || before?.outcome === null) return false;
  return after.phase === 'draw' && after.pile.length === 1 && after.melds.length === 0 && after.players.every(({ cards }) => cards === HAND);
}

function receiving(old: TableView, now: TableView, you: number | null): () => void {
  const into = received(old, now, you, false);
  const lying = old.pile.filter(id => !now.pile.includes(id)).map(id => measured(spreadOpen() ? `#spread [data-card="${String(id)}"]` : '#pile > :first-child'));
  const spot = measured('#stock .back');
  const taken = old.phase === 'draw' && now.stock === old.stock;
  return () => { if (taken || now.stock < old.stock) handOver(into, index => (taken ? lying[index] ?? null : spot), 0); };
}

export function arrive(variant: Variant, shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const view = ownView(variant, shown);
  const before = continuous === null ? null : ownView(variant, continuous);
  const { table, you } = view;
  const old = before?.table ?? null;
  const fresh = dealt(last === null ? null : ownView(variant, last).table, table);
  const receive = old === null || table === null || old.outcome !== null ? null : receiving(old, table, you);
  const after = settleIn(before, view, { fresh, renewed: false, heard: [] });
  foldSpread(old, table, fresh, you);
  return () => {
    if (fresh && table !== null) deal(table, you, table.pile.map(id => `#pile [data-card="${String(id)}"]`), DEAL, 0);
    receive?.();
    after();
  };
}
