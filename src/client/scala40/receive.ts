import type { AnyTable, AnyView } from '../../views.ts';
import { deal } from '../dealing.ts';
import { adoptLaid } from '../laying/adopting.ts';
import { cues } from '../laying/cues.ts';
import { landings } from '../laying/departing.ts';
import { departures } from '../laying/departure.ts';
import { store } from '../store.ts';
import { arrival } from './arrival.ts';
import { dealt } from './dealt.ts';
import { sameHand } from './hands.ts';
import { land } from './land.ts';
import { ownView } from './laying.ts';

const DEAL = 1500;

export function handOut(table: Extract<AnyTable, { readonly discard: number | null }>, you: number | null): void {
  if (table.discard === null) throw new Error('a new hand starts with a card in the pile');
  deal(table, you, [`#pile [data-card="${String(table.discard)}"]`], DEAL, 0);
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const view = ownView(shown);
  const before = continuous === null ? null : ownView(continuous);
  const held = last === null ? null : ownView(last).table;
  const { table, you } = view;
  const arrived = arrival(before?.table ?? null, table);
  if (arrived?.seat === you) store.drawn = { card: arrived.card, moved: false };
  else if (table?.turn !== you) store.drawn = null;
  const after = landings(departures(before, view), cues(before, view));
  if (held === null || table === null || !sameHand(held, table)) store.arranged = null;
  const fresh = dealt(held, table);
  adoptLaid(view, before !== null);
  return () => {
    if (fresh && table !== null) handOut(table, you);
    if (arrived !== null) land(arrived, you);
    after();
  };
}
