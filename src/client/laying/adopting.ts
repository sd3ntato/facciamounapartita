import { cardsOf } from '../../game/laid.ts';
import type { Place } from '../../geometry.ts';
import type { View } from '../../views.ts';
import { store } from '../store.ts';
import { answered, overtaken } from './awaiting.ts';
import { laidTable, type LaidTable, laying, stagedCards } from './laying.ts';
import { groupKey, meldKey, placeOf } from './layout.ts';

function adopt(table: LaidTable | null, you: number | null): void {
  const own = table?.turn === you ? table.draft : [];
  answered(own);
  laying.staged = own.map(group => ({ key: group.key, cards: [...group.cards], at: group.at }));
  laying.keys = Math.max(laying.keys, ...own.map(group => group.key + 1));
}

function placed(table: LaidTable, key: string): Place | null {
  const index = table.melds.findIndex((_, at) => meldKey(at) === key);
  if (index >= 0) return placeOf(table, index);
  return table.draft.find(group => groupKey(group.key) === key)?.at ?? null;
}

function landed(table: LaidTable | null): void {
  const sliding = laying.sliding;
  if (sliding === null || sliding.held) return;
  const at = table === null ? null : placed(table, sliding.key);
  if (at === null || (at.x === sliding.at.x && at.y === sliding.at.y)) laying.sliding = null;
}

function ahead(table: LaidTable | null, you: number | null): boolean {
  return table?.turn === you && stagedCards().every(id => table.hand?.includes(id) === true || cardsOf(table.draft).includes(id)) && overtaken(table.draft);
}

export function adoptLaid({ table, you }: View<LaidTable>, continuous: boolean): void {
  landed(table);
  if (!continuous || !ahead(table, you)) adopt(table, you);
}

export function rejectLaid(): void {
  if (laying.sliding?.held === false) laying.sliding = null;
  const view = store.view;
  if (view !== null) adopt(view.table === null ? null : laidTable(view.table), view.you);
}
