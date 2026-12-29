import { pristine } from '../../canasta/deal.ts';
import type { TableView } from '../../canasta/table.ts';
import type { AnyView } from '../../views.ts';
import { deal } from '../dealing.ts';
import { measured } from '../landing.ts';
import { handOver, received, settleIn } from '../laying/arriving.ts';
import { ownView } from './tables.ts';

const DEAL = 1500;

function dealt(before: TableView | null, after: TableView | null): boolean {
  if (after === null || before?.outcome === null) return false;
  return pristine({ ...after, threes: after.sides.reduce((sum, { threes }) => sum + threes.length, 0) });
}

function receiving(old: TableView, now: TableView, you: number | null): () => void {
  const into = received(old, now, you, false);
  const from = measured(now.stock < old.stock ? '#stock .back' : '#pile > :first-child');
  return () => { if (old.phase === 'draw') handOver(into, () => from, 0); };
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const view = ownView(shown);
  const before = continuous === null ? null : ownView(continuous);
  const { table, you } = view;
  const old = before?.table ?? null;
  const fresh = dealt(last === null ? null : ownView(last).table, table);
  const receive = old === null || table === null || old.outcome !== null ? null : receiving(old, table, you);
  const after = settleIn(before, view, { fresh, renewed: false, heard: [] });
  return () => {
    if (fresh && table !== null) deal(table, you, table.discard === null ? [] : [`#pile [data-card="${String(table.discard)}"]`], DEAL, 0);
    receive?.();
    after();
  };
}
