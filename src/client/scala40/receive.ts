import type { Place } from '../../geometry.ts';
import type { TableView } from '../../scala40/table.ts';
import type { AnyView, View } from '../../views.ts';
import { deal } from '../dealing.ts';
import { store } from '../store.ts';
import { arrival } from './arrival.ts';
import { cues } from './cues.ts';
import { dealt } from './dealt.ts';
import { landings } from './departing.ts';
import { departures } from './departure.ts';
import { sameHand } from './hands.ts';
import { land } from './land.ts';
import { laying, ownView } from './laying.ts';
import { groupKey, meldKey, placeOf } from './layout.ts';

const DEAL = 1500;

function adopt(view: View<TableView>): void {
  const own = view.table?.turn === view.you ? view.table?.draft ?? [] : [];
  laying.staged = own.map(group => ({ key: group.key, cards: [...group.cards], at: group.at }));
  laying.keys = Math.max(laying.keys, ...own.map(group => group.key + 1));
}

function placed(table: TableView, key: string): Place | null {
  const index = table.melds.findIndex((_, at) => meldKey(at) === key);
  if (index >= 0) return placeOf(table, index);
  return table.draft.find(group => groupKey(group.key) === key)?.at ?? null;
}

function landed(view: View<TableView>): void {
  const sliding = laying.sliding;
  if (sliding === null || sliding.held) return;
  const at = view.table === null ? null : placed(view.table, sliding.key);
  if (at === null || (at.x === sliding.at.x && at.y === sliding.at.y)) laying.sliding = null;
}

function handOut(table: TableView, you: number | null): void {
  if (table.discard === null) throw new Error('a new hand starts with a card in the pile');
  deal(table, you, `#pile [data-card="${String(table.discard)}"]`, DEAL);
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
  landed(view);
  adopt(view);
  return () => {
    if (fresh && table !== null) handOut(table, you);
    if (arrived !== null) land(arrived, you);
    after();
  };
}

export function rejected(): void {
  if (laying.sliding?.held === false) laying.sliding = null;
  if (store.view !== null) adopt(ownView(store.view));
}
