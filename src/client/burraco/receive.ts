import type { TableView } from '../../burraco/table.ts';
import type { AnyView } from '../../views.ts';
import { deal } from '../dealing.ts';
import { measured } from '../landing.ts';
import { handOver, received, settleIn } from '../laying/arriving.ts';
import { foldSpread, spreadOpen } from '../laying/spread.ts';
import { FLIGHT } from '../motion.ts';
import { waiting } from '../pacing.ts';
import { dealt } from './dealt.ts';
import { ownView } from './tables.ts';

const DEAL = 1500;

function receiving(old: TableView, now: TableView, you: number | null): () => void {
  const reached = now.pots < old.pots;
  const into = received(old, now, you, reached);
  const lying = old.pile.map(id => measured(spreadOpen() ? `#spread [data-card="${String(id)}"]` : '#pile > :first-child'));
  const spot = measured(reached ? '#pots .back' : '#stock .back');
  const taken = !reached && now.stock === old.stock;
  return () => { handOver(into, index => (taken ? lying[index] ?? null : spot), reached ? waiting() + FLIGHT : 0); };
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const view = ownView(shown);
  const before = continuous === null ? null : ownView(continuous);
  const { table, you } = view;
  const old = before?.table ?? null;
  const fresh = dealt(last === null ? null : ownView(last).table, table);
  const receive = old === null || table === null || old.outcome !== null ? null : receiving(old, table, you);
  const renewed = old !== null && table !== null && table.pots < old.pots && old.turn === you;
  const after = settleIn(before, view, { fresh, renewed, heard: [] });
  foldSpread(old, table, fresh, you);
  return () => {
    if (fresh && table !== null) deal(table, you, table.pile.map(id => `#pile [data-card="${String(id)}"]`), DEAL, 0);
    receive?.();
    after();
  };
}
